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


##  CI/CD Pipeline Details

Steps in the Jenkins pipeline:

- Checkout code from GitHub

- Install dependencies (npm for frontend, pip for backend)

- Run tests (pytest, frontend tests)

- Build artifacts and Docker images

- Push images to Docker Hub

- Apply Terraform to provision/update infrastructure

- Benefits: automated deployments, faster release cycle, less human error.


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






