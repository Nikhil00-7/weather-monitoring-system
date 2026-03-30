                           Cloud-Native Weather Monitoring System

## Project Overview

The Cloud-Native Weather Monitoring System is a production-grade, highly available, and scalable web application deployed on AWS using modern DevOps practices and Infrastructure as Code (IaC).

The entire cloud infrastructure is provisioned and managed using Terraform with a modular architecture, ensuring reusable, maintainable, and version-controlled infrastructure deployments.

The application follows a decoupled architecture where the backend is containerized and auto-scaled, while the frontend is globally distributed using a CDN for optimized performance.


## Architecture / System Design

Include:

- Frontend (React)

- Backend (Python API)

- CDN (CloudFront)

- Auto-scaling backend containers

- Terraform-managed infrastructure

- CI/CD pipeline (Jenkins)

    
## Backend Traffic Flow

<pre>
User Request
   ↓
Application Load Balancer (Public Subnet)
   ↓
Auto Scaling Group
   ↓
EC2 Instances
   ↓
Docker Container (Backend Application)

High Availability:
   ↓
Multi-AZ Deployment
   ↓
ALB Health Checks
   ↓
Auto Scaling Policies
</pre>


## Technology Stack

- Frontend: React.js

- Backend: Python, Flask/FastAPI

- CI/CD: Jenkins

- Containerization: Docker

- Cloud: AWS (EC2, S3, CloudFront, Auto Scaling, VPC, Security Groups)

- Infrastructure as Code: Terraform


## CI/CD Pipeline Details

### Pipeline Steps:

1. **Checkout code from GitHub**
   - Clones the repository from main branch

2. **Install dependencies**
   - Frontend: npm packages using `npm ci --prefer-offline`
   - Backend: Python virtual environment with pip dependencies

3. **Run tests with code quality checks**
   - **Frontend**: ESLint for code quality + unit tests
   - **Backend**: Pylint for code quality + pytest for unit tests
   - Parallel execution for faster feedback

4. **Build artifacts and Docker images**
   - Frontend: Production build archived as zip
   - Backend: Docker image with build number and commit labels

5. **Docker image security scan**
   - Trivy vulnerability scanning for HIGH and CRITICAL issues
   - Ensures secure container images before deployment

6. **Push images to Docker Hub**
   - Authenticated push to registry

7. **Apply Terraform to provision/update infrastructure**
   - Provisions EC2 instances with remote state management

8. **Deploy with Blue-Green strategy**
   - Zero-downtime deployment between blue/green environments
   - Health checks and smoke testing before traffic switch
   - Automatic rollback on deployment failure
   - Preserves previous working version

### Key Features Implemented:

**Code Quality Checks** - ESLint (frontend) and Pylint (backend)  
**Docker Image Scanning** - Trivy security vulnerability scanning  
**Blue-Green Deployment** - Zero-downtime releases  
**Automatic Rollback** - Failed deployments revert instantly  
**Parallel Execution** - Faster build and test cycles  

### Benefits:

- **Automated deployments** - No manual intervention required
- **Faster release cycle** - Parallel test execution reduces build time
- **Reduced human error** - Consistent, repeatable process
- **Improved code quality** - Automated linting catches issues early
- **Enhanced security** - Container vulnerability scanning
- **High availability** - Zero-downtime deployments with instant rollback

## Key Features 

- Backend auto-scaled using AWS Auto Scaling

- Frontend globally distributed via CloudFront CDN

- Secure infrastructure with IAM, Security Groups, and HTTPS

- Dockerized applications for consistency and portability

- Terraform modules for reusability

## Future Enhancements 

- Add monitoring and alerting with CloudWatch/Grafana

- Add database for storing historical weather data

- Implement rollback strategy in CI/CD pipeline

- Add automated frontend cache invalidation for CloudFront






