pipeline {

    agent any 

    tools{
        nodejs 'node22'
    }

    environment{
        PATH = "/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
    }

    stages{

        stage('Checkout Code'){
            steps{
                git branch: 'main', url: "https://github.com/Nikhil00-7/weather-monitoring-system.git"
            }
        }

        stage("Install Frontend Dependency"){
            steps{
                dir('frontend/weather-app'){
                    sh 'npm install'
                }
            }
        }

        stage('Install Backend Dependency'){
            steps{
                dir('backend'){
                    sh '''
                    set -e
                      python3 -m venv venv
                 ./venv/bin/pip install --upgrade pip
                ./venv/bin/pip install -r requirements.txt
               ./venv/bin/pip install pytest
                    '''
                }
            }
        }

        stage("Build Frontend"){
            steps{
                dir('frontend/weather-app'){
                    sh 'npm run build'
                }
            }
        } 

        stage("Build Backend"){
            steps{
                dir("backend"){
                    sh "./venv/bin/python -m py_compile main.py"
                }
            }
        }

        stage("Test Frontend"){
            steps{
                dir("frontend/weather-app"){
                    sh 'npm test'
                }
            }
        }

        stage("Test Backend"){
            steps{
                dir("backend"){
                    sh "./venv/bin/pytest"
                }
            }
        }

        stage('Create Frontend Artifact'){
            steps{
                dir("frontend/weather-app"){
                    sh 'zip -r frontend-build.zip build/'
                }
            }
        }

        stage("Create Backend Artifact"){
            steps{
                dir('backend'){
                    sh 'zip -r backend.zip . -x "venv/*" "__pycache__/*"'
                }
            }
        }

        stage("Archive Artifacts"){
            steps{
                archiveArtifacts artifacts: '**/*.zip', fingerprint: true
            }
        }

        stage("Build and Push Docker Backend Image"){
            steps{
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-login',
                        usernameVariable: 'USER',
                        passwordVariable: 'PASS'
                    )
                ]){
                    dir("backend"){
                        sh 'echo $PASS | docker login -u $USER --password-stdin'
                        sh "docker build -t docdon0007/weather-backend:${env.BUILD_NUMBER} ."
                        sh "docker push docdon0007/weather-backend:${env.BUILD_NUMBER}"
                        sh 'docker logout'
                    }
                }
            }
        }

        stage("Terraform init"){
          steps{
            script{
                dir("Terraform"){
                    sh "terraform init"
                }
            }
          }
        }

        stage("Terraform plan"){
            steps{
                script{
                    dir("Terraform"){
                        sh "terraform plan"
                    }
                }
            }
        }

        stage("Terraform apply"){
            steps{
                script{
                    dir("Terraform"){
                        sh "terraform apply --auto-approve"
                    }
                }
            }
        }
    }  
}