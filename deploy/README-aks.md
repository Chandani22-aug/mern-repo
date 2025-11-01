# AKS/ACR/Helm deployment

This folder contains a production-ready Helm chart and a sample Azure DevOps pipeline to:

1) Build Docker images for backend and frontend
2) Push them to Azure Container Registry (ACR)
3) Deploy to Azure Kubernetes Service (AKS) with Helm

## Prerequisites
- AKS and ACR already provisioned (your Terraform pipeline)
- AKS has pull permissions on ACR (AKS managed identity attached or acrPull role assigned)
- NGINX Ingress Controller installed on the cluster (or set `ingress.enabled=false`)
- Azure DevOps service connections:
  - Docker Registry (to ACR) => set the ID in `dockerRegistryServiceConnection`
  - Azure Resource Manager => set the ID in `azureSubscription`

## Pipeline
Use `azure-pipelines-aks.yml` in the repo root as the second pipeline.

Variables to set in the pipeline UI or Variable Group:
- acrName (e.g., myacr123)
- dockerRegistryServiceConnection (service connection name/ID)
- azureSubscription (ARM service connection name/ID)
- aksResourceGroup, aksClusterName
- k8sNamespace (default: mern-shop)
- ingressHost (e.g., shop.contoso.com)
- imageTag (optional; default BuildId)
- Secrets (pipeline variables or KeyVault-linked):
  - MONGO_URI
  - SECRET_KEY
  - COOKIE_EXPIRATION_DAYS (optional, default 7)
  - OTP_EXPIRATION_TIME (optional, default 300000)
  - PASSWORD_RESET_TOKEN_EXPIRATION (optional, default 15m)

The frontend is built with `REACT_APP_BASE_URL=/api`. The chart configures three ingresses:
- `/` -> frontend service
- `/api` -> backend service (with path rewrite to `/`)
- `/uploads` and `/image-proxy` -> backend service (no rewrite)

Your backend CORS env `ORIGIN` is set from the Helm value `backend.env.origin` and should match `https://<ingressHost>` (or `http://` if not using TLS).

## Local overrides
You can helm override at deploy time or create a custom values file:

```
helm upgrade --install mern-shop ./deploy/helm/mern-shop \
  -n mern-shop \
  -f my-values.yaml \
  --set backend.image.repository=<ACR>/mern-ecommerce/backend \
  --set backend.image.tag=<TAG> \
  --set frontend.image.repository=<ACR>/mern-ecommerce/frontend \
  --set frontend.image.tag=<TAG> \
  --set ingress.enabled=true --set ingress.host=<HOST>
```

## Notes
- If you use Application Gateway Ingress Controller instead of NGINX, adjust `ingress.className` and annotations.
- If ACR is not attached to AKS, create a docker-registry pull secret and set `imagePullSecrets` (template not included by default).
- If you prefer to expose backend on a separate host (api.<host>), split ingress definitions accordingly.
