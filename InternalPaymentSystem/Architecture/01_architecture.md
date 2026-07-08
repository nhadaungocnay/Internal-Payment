# 1. System Architecture

## 1.1. High-Level Component Diagram
```mermaid
flowchart TD
    %% Define Nodes
    Client["Client (Frontend React/Next.js)"]
    API["API Gateway (NestJS)"]
    Auth["Auth Module (JWT)"]
    Budget["Budget Module"]
    Org["Master Data (Org, Product)"]
    Trans["Transaction Module"]
    Workflow["Workflow Engine"]
    DB[(PostgreSQL)]
    Cache[(Redis - optional)]

    %% Connections
    Client -- "REST / JSON" --> API
    API --> Auth
    API --> Budget
    API --> Org
    API --> Trans
    
    Trans -- "Triggers" --> Workflow
    Workflow -- "Checks Available" --> Budget
    Budget -- "Fetches Data" --> Org
    
    Budget --> DB
    Org --> DB
    Trans --> DB
    Workflow --> DB
    Auth --> DB
    
    Workflow -.-> Cache
```

## 1.2. Transaction Approval Flow (Sequence Diagram)
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API as Transaction API
    participant WF as Workflow Engine
    participant DB as PostgreSQL

    User->>Frontend: Create/Submit Request
    Frontend->>API: POST /v1/requests/:id/submit
    
    API->>DB: Get Request Entity & Check Validity
    API->>WF: triggerNodeSubmit(requestNodeID)
    
    WF->>DB: Find Approval Tree for node
    WF->>WF: Calculate Current Approver
    
    alt Needs Approval
        WF->>DB: Update Transaction Status = PENDING
        WF->>DB: Save Workflow History
        WF-->>API: Returns Success
        API-->>Frontend: HTTP 200 (Submit Success)
        Frontend-->>User: Show Pending Status
    else No Approver Found / End of Line
        WF->>DB: Update Transaction Status = APPROVED
        WF->>API: trigger "onApproved" Hook
        API->>DB: Commit Budget / Finish Transaction
        WF-->>API: Returns Success
        API-->>Frontend: HTTP 200 (Auto-Approved)
    end
```

## 1.3. Budget Checking Lifecycle
```mermaid
flowchart LR
    A[DRAFT] -->|Submit| B[PENDING]
    B -->|Approve| C[APPROVED]
    B -->|Reject| D[REJECTED]
    
    subgraph Budget State
        H(HOLD) -->|On Approve| CM(COMMITTED)
        H -->|On Reject| CA(CANCELLED)
    end
    
    A -. "Create Request" .-> H
    C -. "Budget Approved" .-> CM
    D -. "Budget Cancelled" .-> CA
```
