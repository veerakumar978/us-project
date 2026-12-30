# Cloud Deployment Architecture

AWS is the expected client-provided environment (brief §6), but there is no access yet. The POC is therefore packaged as containers and can run locally or on any agreed host. The AWS design below is a RECOMMENDATION and not a cost commitment.

```mermaid
flowchart LR
    U["Browser"] -->|HTTPS| CF["CloudFront"]
    CF -->|"Web files"| S3["Private S3 bucket"]
    CF -->|"/api"| LB["Load balancer"]
    subgraph VPC
        LB --> APP["Application container<br/>ECS Fargate"]
        APP --> DB[("RDS PostgreSQL<br/>private subnet")]
    end
    APP --> SM["Secrets Manager"]
    APP --> CW["CloudWatch"]
```

The website and API share one address, which keeps the session cookie simple and avoids cross-origin settings.

## Environments

| Environment | Purpose | Data | Status |
|---|---|---|---|
| Local | Development | Synthetic | Can start without AWS |
| Shared demo | Client demonstrations | Synthetic, resettable | Host to be agreed |
| Production | – | – | Outside the POC |

The demo site should not be open to everyone. Limit it with an access list or an additional shared password, and ask search engines not to index it.

## Decisions required

| ID | Decision | Owner | Default if undecided |
|---|---|---|---|
| CLD-01 | AWS account owner and billing | Client | No AWS deployment |
| CLD-02 | Region | Client, with legal (Q-22) | A US region |
| CLD-03 | Access for Nova5 | Client | Named users, temporary credentials, multi-factor, least privilege |
| CLD-04 | Network: domain, certificate, who can connect | Client and Nova5 | Restricted demo address |
| CLD-05 | Database hosting | Joint | Smallest suitable managed PostgreSQL |
| CLD-06 | Application hosting | Joint | ECS Fargate; a single server is acceptable for a short demonstration |
| CLD-07 | Secrets | Joint | AWS Secrets Manager; never in source control |
| CLD-08 | Logs, retention and alerts | Joint | CloudWatch; short retention |
| CLD-09 | Who deploys and who fixes | Joint | Nova5 for the POC |
| CLD-10 | Budget and alert level | Client | No resources created before a limit is set |

## Release process

1. A change is reviewed.
2. Automated build, tests, dependency scan and secret scan run.
3. A versioned container and web package are created.
4. They are released to the demo environment with approval.
5. A short check covers sign-in and one path per module.
6. If it fails, the previous version is restored.

Infrastructure should be described as code once access exists, so the environment can be rebuilt and removed. Nothing has been deployed in Phase 1.
