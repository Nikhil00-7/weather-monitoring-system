
def retryWithDelay(Closure body, int maxRetries, int delay) {
    for (int attempt = 1; attempt <= maxRetries; attempt++) {
        try { 
            body(); 
            return 
        } catch (Exception e) { 
            echo "Attempt ${attempt}/${maxRetries} failed: ${e.message}"
            if (attempt == maxRetries) { 
                error("Failed after ${maxRetries} attempts: ${e.message}") 
            }
            sleep(time: delay, unit: 'SECONDS')
        }
    }
}

def sendSlackMessage(String status, String color, String details = "") {
    def duration = currentBuild.durationString
    slackSend(
        channel: "#devops",
        color: color,
        message: """*${status}*: Job `${env.JOB_NAME}` #${env.BUILD_NUMBER}
        Branch: `${env.GIT_BRANCH ?: 'main'}`
        Duration: ${duration}
        ${details}
        URL: ${env.BUILD_URL}"""
    )
}

pipeline {
    agent any 

    tools { nodejs 'node22' }

    environment {
        PATH = "/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        MAX_RETRIES = "3"
        DELAY_RETRIES = "30"
        DOCKER_REGISTRY = 'docdon0007'
        APP_NAME = "weather-backend"
        IMAGE = ""                    
        EC2_IP = ""
        TF_STATE_BUCKET = "weather-monitoring-terraform-state"  
    }

    parameters {
        booleanParam(name: "SKIP_FRONTEND", defaultValue: false, description: "Skip frontend pipeline")
        booleanParam(name: "SKIP_BACKEND", defaultValue: false, description: "Skip backend pipeline")
        booleanParam(name: "SKIP_TERRAFORM", defaultValue: false, description: "Skip Terraform provisioning")
        choice(name: "DEPLOYMENT_STRATEGY", choices: ['blue-green', 'rolling'], description: "Deployment strategy")
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipStagesAfterUnstable()
        timeout(time: 1, unit: 'HOURS')
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    stages {
        stage('Parameter Validation') {
            steps {
                script {
                    if (params.SKIP_FRONTEND && params.SKIP_BACKEND) {
                        error("Cannot skip both frontend and backend pipelines")
                    }
                    echo "Deployment Strategy: ${params.DEPLOYMENT_STRATEGY}"
                }
            }
        }

        stage('Checkout Code') {
            steps { 
                git branch: 'main', url: "https://github.com/Nikhil00-7/weather-monitoring-system.git" 
            }
        }

        stage("Pre Check") {
            steps {
                script {
                    def requiredFiles = ["Dockerfile", "package.json", "requirements.txt"]
                    requiredFiles.each { file ->
                        if (!fileExists(file)) error("${file} is missing")
                    }
                    echo "Pre checks passed"
                    sh 'docker --version'
                }
            }
        }

        stage("Terraform Init & Apply") {
            when { expression { !params.SKIP_TERRAFORM } }
            steps {
                dir("Terraform") {
                    script {
                        if (env.TF_STATE_BUCKET) {
                            sh """
                                cat > backend.tf << EOF
                                terraform {
                                  backend "s3" {
                                    bucket = "${env.TF_STATE_BUCKET}"
                                    key    = "terraform.tfstate"
                                    region = "us-east-1"
                                  }
                                }
                                EOF
                            """
                        }
                        
                        sh "terraform init -input=false"
                        
                        def planOutput = sh(script: "terraform plan -no-color -input=false", returnStdout: true)
                        echo "Terraform Plan: ${planOutput}"
                        
                        if (planOutput.contains("No changes") && !planOutput.contains("No changes.")) {
                            echo "No infrastructure changes needed"
                        } else {
                            sh "terraform apply -auto-approve -input=false"
                        }
                        
                        retry(3) {
                            env.EC2_IP = sh(script: "terraform output -raw ec2_public_ip", returnStdout: true).trim()
                            if (!env.EC2_IP) {
                                error("Failed to retrieve EC2 public IP from Terraform output")
                            }
                        }
                        
                        echo "Provisioned EC2 IP: ${env.EC2_IP}"
                        
                        retry(5) {
                            sh """
                                timeout 10s ssh -o StrictHostKeyChecking=no -o ConnectTimeout=5 ubuntu@${env.EC2_IP} 'echo SSH ready' || \
                                (echo "SSH not ready, waiting..." && sleep 10 && exit 1)
                            """
                        }
                    }
                }
            }
        }

        stage("Frontend Pipeline") {
            when { expression { !params.SKIP_FRONTEND } }
            stages {
                stage("Install Frontend Dependencies") {
                    steps {
                        retryWithDelay({
                            dir('frontend/weather-app') { 
                                sh 'npm ci --prefer-offline' 
                            }
                        }, env.MAX_RETRIES.toInteger(), env.DELAY_RETRIES.toInteger())
                    }
                }

                stage("Frontend Parallel Tasks") {
                    failFast true
                    parallel {
                        stage("Lint") { 
                            steps { 
                                dir('frontend/weather-app') { 
                                    sh 'npm run lint' 
                                } 
                            } 
                        }
                        stage("Tests") { 
                            steps { 
                                dir('frontend/weather-app') { 
                                    sh 'npm test -- --watchAll=false' 
                                } 
                            } 
                        }
                        stage("Build") { 
                            steps { 
                                dir('frontend/weather-app') { 
                                    sh 'npm run build' 
                                } 
                            } 
                        }
                    }
                }

                stage("Archive Frontend Artifact") {
                    steps { 
                        dir('frontend/weather-app') { 
                            sh 'zip -r frontend-build.zip build/'
                            archiveArtifacts artifacts: 'frontend-build.zip', allowEmptyArchive: true
                        } 
                    }
                }
                
                stage("Deploy Frontend to S3") {
                    when { expression { false } } 
                    steps {
                        withAWS(credentials: 'aws-credentials', region: 'us-east-1') {
                            dir('frontend/weather-app/build') {
                                s3Upload(file: '', bucket: 'weather-app-bucket', path: '/')
                            }
                        }
                    }
                }
            }
        }

        stage("Backend Pipeline") {
            when { expression { !params.SKIP_BACKEND } }
            stages {
                stage("Install Backend Dependencies") {
                    steps {
                        retryWithDelay({
                            dir('backend') {
                                sh '''
                                    python3 -m venv venv
                                    ./venv/bin/pip install --upgrade pip
                                    ./venv/bin/pip install -r requirements.txt
                                    ./venv/bin/pip install pytest pylint
                                '''
                            }
                        }, env.MAX_RETRIES.toInteger(), env.DELAY_RETRIES.toInteger())
                    }
                }

                stage("Backend Parallel Tasks") {
                    failFast true
                    parallel {
                        stage("Lint") { 
                            steps { 
                                dir('backend') { 
                                    sh './venv/bin/pylint *.py --exit-zero' 
                                } 
                            } 
                        }
                        stage("Tests") { 
                            steps { 
                                dir('backend') { 
                                    sh './venv/bin/pytest --junitxml=test-results.xml' 
                                    junit 'test-results.xml'
                                } 
                            } 
                        }
                        stage("Build Check") { 
                            steps { 
                                dir('backend') { 
                                    sh './venv/bin/python -m py_compile main.py' 
                                } 
                            } 
                        }
                    }
                }

                stage("Docker Build") {
                    steps {
                        retryWithDelay({
                            dir('backend') {
                                script {
                                    env.IMAGE = "${DOCKER_REGISTRY}/${APP_NAME}:${env.BUILD_NUMBER}"
                                    sh "docker build -t ${env.IMAGE} --label build=${env.BUILD_NUMBER} --label commit=${env.GIT_COMMIT} ."
                                    echo "Docker image built: ${env.IMAGE}"
                                }
                            }
                        }, env.MAX_RETRIES.toInteger(), env.DELAY_RETRIES.toInteger())
                    }
                }

                stage("Docker Image Scan") {
                    steps {
                        retryWithDelay({
                            echo "Scanning Docker image with Trivy..."
                            sh """
                                docker run --rm \
                                  aquasec/trivy image \
                                  --exit-code 0 \
                                  --severity HIGH,CRITICAL \
                                  --timeout 5m \
                                  --format table \
                                  ${env.IMAGE}
                            """
                        }, env.MAX_RETRIES.toInteger(), env.DELAY_RETRIES.toInteger())
                    }
                }

                stage("Docker Push") {
                    steps {
                        withCredentials([usernamePassword(credentialsId: 'docker-login', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                            retryWithDelay({
                                sh """
                                    echo \$DOCKER_PASS | docker login -u \$DOCKER_USER --password-stdin
                                    docker push ${env.IMAGE}
                                """
                            }, env.MAX_RETRIES.toInteger(), env.DELAY_RETRIES.toInteger())
                        }
                    }
                }
            }
        }

        stage("Deploy to EC2") {
            when { 
                expression { 
                    !params.SKIP_BACKEND && env.IMAGE && env.EC2_IP 
                } 
            }
            steps {
                script {
                    sshagent(['aws-ec2-key']) {
                        if (params.DEPLOYMENT_STRATEGY == 'blue-green') {
                            deployBlueGreen()
                        } else {
                            deployRolling()
                        }
                    }
                }
            }
        }
        
        stage("Post-Deployment Validation") {
            when { expression { !params.SKIP_BACKEND && env.EC2_IP } }
            steps {
                script {
                    sshagent(['aws-ec2-key']) {
                        retry(3) {
                            sh """
                                ssh -o StrictHostKeyChecking=no ubuntu@${env.EC2_IP} '
                                    echo "Performing health checks..."
                                    
                                    if ! curl -f http://localhost:8080/health; then
                                        echo "Health check failed"
                                        exit 1
                                    fi
                                    
                                    if ! curl -f http://localhost:8080/api/status; then
                                        echo "Status check failed"
                                        exit 1
                                    fi
                                    
                                    if ! docker ps | grep -q "${APP_NAME}"; then
                                        echo "Container not running"
                                        exit 1
                                    fi
                                    
                                    echo "All validation checks passed"
                                '
                            """
                        }
                    }
                }
            }
        }
        
        stage("Cleanup Old Docker Images") {
            when { 
                expression { 
                    !params.SKIP_BACKEND && env.EC2_IP 
                } 
            }
            steps {
                script {
                    sshagent(['aws-ec2-key']) {
                        sh """
                            ssh -o StrictHostKeyChecking=no ubuntu@${env.EC2_IP} '
                                echo "Cleaning up old images..."
                                docker image prune -f --filter "until=24h"
                                docker container prune -f --filter "until=24h"
                                docker system df
                            '
                        """
                    }
                }
            }
        }
    }

    post {
        success { 
            script {
                def details = "Image: ${env.IMAGE ?: 'N/A'}\nEC2: ${env.EC2_IP ?: 'N/A'}"
                sendSlackMessage("SUCCESS", "good", details)
            }
        }
        failure {
            script {
                def errorMsg = currentBuild.rawBuild.getLog(100).findAll { it.contains('ERROR') || it.contains('FAILED') }.join('\n')
                def details = "Error: ${errorMsg.take(500)}\nImage: ${env.IMAGE ?: 'N/A'}\nEC2: ${env.EC2_IP ?: 'N/A'}"
                sendSlackMessage("FAILED", "danger", details)
                
                
                if (env.EC2_IP && !params.SKIP_BACKEND) {
                    sshagent(['aws-ec2-key']) {
                        sh """
                            ssh -o StrictHostKeyChecking=no ubuntu@${env.EC2_IP} '
                                echo "=== Rolling back deployment ==="
                                
                                # Get previous active container
                                if docker ps --format "{{.Names}}" | grep -q "${APP_NAME}-blue"; then
                                    PREV_ACTIVE="blue"
                                    PREV_PORT=8080
                                elif docker ps --format "{{.Names}}" | grep -q "${APP_NAME}-green"; then
                                    PREV_ACTIVE="green"
                                    PREV_PORT=8081
                                else
                                    echo "No active container found, skipping rollback"
                                    exit 0
                                fi
                                
                                echo "Rolling back to \${PREV_ACTIVE} on port \${PREV_PORT}"
                                
                                # Update nginx
                                sudo sed -i "s|localhost:808[01]|localhost:\${PREV_PORT}|g" /etc/nginx/nginx.conf
                                sudo nginx -s reload
                                
                                # Cleanup failed containers
                                docker rm -f ${APP_NAME}-new-* 2>/dev/null || true
                                docker rm -f ${APP_NAME}-blue-new 2>/dev/null || true
                                docker rm -f ${APP_NAME}-green-new 2>/dev/null || true
                                
                                echo "Rollback completed"
                            '
                        """
                    }
                }
            }
        }
        unstable {
            sendSlackMessage("UNSTABLE", "warning", "Some tests failed but deployment may have succeeded")
        }
        always {
            cleanWs()
        }
    }
}

def deployBlueGreen() {
    def timestamp = System.currentTimeMillis()
    
    sh """
        ssh -o StrictHostKeyChecking=no -o BatchMode=yes ubuntu@${EC2_IP} '
            set -e
            IMAGE="${env.IMAGE}"
            APP_NAME="${env.APP_NAME}"
            NEW_CONTAINER="${APP_NAME}-new-${env.BUILD_NUMBER}-${timestamp}"
            
            # Determine active deployment
            if docker ps --format "{{.Names}}" | grep -q "^${APP_NAME}-blue\$"; then
                ACTIVE="blue"
                NEW_COLOR="green"
                NEW_PORT=8081
                OLD_PORT=8080
            elif docker ps --format "{{.Names}}" | grep -q "^${APP_NAME}-green\$"; then
                ACTIVE="green"
                NEW_COLOR="blue"
                NEW_PORT=8080
                OLD_PORT=8081
            else
                ACTIVE="none"
                NEW_COLOR="blue"
                NEW_PORT=8080
                OLD_PORT=""
                echo "First deployment - initializing"
            fi
            
            echo "Active: \${ACTIVE} | Deploying \${NEW_COLOR} on port \${NEW_PORT}"
            
            # Pull latest image
            docker pull \$IMAGE
            
            # Remove existing container with same color
            docker rm -f ${APP_NAME}-\${NEW_COLOR} || true
            
            # Start new container
            docker run -d \\
                --name ${APP_NAME}-\${NEW_COLOR} \\
                -p \${NEW_PORT}:8080 \\
                --restart unless-stopped \\
                --label "deployment=${env.BUILD_NUMBER}" \\
                --label "timestamp=${timestamp}" \\
                \$IMAGE
            
            # Wait for container to be ready
            sleep 5
            
            # Smoke test with retry
            echo "Smoke testing http://localhost:\${NEW_PORT}/health ..."
            for i in 1 2 3 4 5; do
                if curl -f --max-time 5 "http://localhost:\${NEW_PORT}/health" 2>/dev/null; then
                    echo "Smoke test PASSED"
                    break
                fi
                if [ \$i -eq 5 ]; then
                    echo "Smoke test FAILED after 5 attempts"
                    docker logs ${APP_NAME}-\${NEW_COLOR} --tail 100
                    docker rm -f ${APP_NAME}-\${NEW_COLOR} || true
                    exit 1
                fi
                echo "Retry \$i/5..."
                sleep 5
            done
            
            # Update nginx if this isn't first deployment
            if [ -n "\${OLD_PORT}" ]; then
                echo "Updating nginx configuration..."
                sudo sed -i "s|localhost:\${OLD_PORT}|localhost:\${NEW_PORT}|g" /etc/nginx/nginx.conf
                sudo nginx -s reload
                
                # Graceful shutdown of old container
                echo "Stopping old container: ${APP_NAME}-\${ACTIVE}"
                docker stop ${APP_NAME}-\${ACTIVE} || true
                docker rm ${APP_NAME}-\${ACTIVE} || true
            fi
            
            echo "Deployment successful - Active color: \${NEW_COLOR}"
        '
    """
}

def deployRolling() {
    sh """
        ssh -o StrictHostKeyChecking=no ubuntu@${EC2_IP} '
            set -e
            IMAGE="${env.IMAGE}"
            APP_NAME="${env.APP_NAME}"
            
            echo "Starting rolling deployment..."
            
            # Pull new image
            docker pull \$IMAGE
            
            # Get current container hash
            CURRENT_HASH=\$(docker ps --filter "name=${APP_NAME}" --format "{{.ID}}" | head -1)
            
            # Create new container with incrementing version
            VERSION=\$(docker ps --filter "name=${APP_NAME}" --format "{{.Names}}" | grep -o "[0-9]*$" | sort -n | tail -1 || echo 0)
            NEW_VERSION=\$((VERSION + 1))
            NEW_CONTAINER="${APP_NAME}-\${NEW_VERSION}"
            
            # Start new container
            docker run -d \\
                --name \${NEW_CONTAINER} \\
                -p 8080:8080 \\
                --restart unless-stopped \\
                --label "rolling=${NEW_VERSION}" \\
                \$IMAGE
            
            # Wait for container to be ready
            sleep 10
            
            # Test new container
            if ! curl -f http://localhost:8080/health; then
                echo "New container health check failed"
                docker logs \${NEW_CONTAINER} --tail 100
                docker rm -f \${NEW_CONTAINER} || true
                exit 1
            fi
            
            # Stop and remove old container if exists
            if [ -n "\${CURRENT_HASH}" ]; then
                echo "Stopping old container..."
                docker stop \${CURRENT_HASH}
                docker rm \${CURRENT_HASH}
            fi
            
            echo "Rolling deployment completed successfully"
        '
    """
}