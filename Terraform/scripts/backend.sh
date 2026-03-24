#!/bin/bash


apt-get update -y


apt-get install -y docker.io


systemctl start docker
systemctl enable docker


until systemctl is-active --quiet docker; do
  echo "Waiting for Docker to start..."
  sleep 2
done


usermod -aG docker ubuntu


docker pull docdon0007/weather-app:latest


docker rm -f weather_service || true


docker run -d \
  --name weather_service \
  --restart always \
  -p 8000:8000 \
  docdon0007/weather-app:latest
