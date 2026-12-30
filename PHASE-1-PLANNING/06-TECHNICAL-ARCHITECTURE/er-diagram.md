# Initial Entity Relationship Diagram

The model is split by module so each diagram stays readable. `USER` is the same entity in every diagram. Fields, rules and POC status are in [database-design.md](database-design.md).

## Identity

```mermaid
erDiagram
    USER ||--|| CREDENTIAL : "signs in with"
    USER ||--|| USER_PROFILE : has
    USER ||--|| USER_PREFERENCE : has
    USER ||--o{ USER_ROLE : holds
    ROLE ||--o{ USER_ROLE : "assigned as"
    USER ||--o{ USER_SKILL : lists
    SKILL ||--o{ USER_SKILL : "listed in"
    USER ||--o{ USER_INTEREST : lists
    INTEREST ||--o{ USER_INTEREST : "listed in"
    USER {
        uuid id PK
        string email UK
        string status
    }
    USER_PROFILE {
        uuid user_id PK,FK
        string display_name
        string headline
        string location
    }
    USER_ROLE {
        uuid user_id FK
        string role_code FK
        string status
    }
```

## U Connect

```mermaid
erDiagram
    USER ||--o{ CONNECTION_REQUEST : "sends or receives"
    USER ||--o{ CONNECTION : "is part of"
    USER ||--o{ FOLLOW : "follows or is followed"
    USER ||--o{ POST : writes
    POST ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    POST ||--o{ REACTION : has
    USER ||--o{ REACTION : gives
    POST {
        uuid id PK
        uuid author_id FK
        string body
        string link_url
        uuid resource_id "U Learn ID, no foreign key"
    }
    CONNECTION {
        uuid user_low_id FK
        uuid user_high_id FK
    }
```

## U Freelancing

```mermaid
erDiagram
    USER ||--o{ PROJECT : "posts as client"
    PROJECT ||--o{ PROJECT_SKILL : needs
    SKILL ||--o{ PROJECT_SKILL : "needed by"
    PROJECT ||--o{ PROPOSAL : receives
    USER ||--o{ PROPOSAL : "sends as freelancer"
    PROPOSAL ||--o| ENGAGEMENT : "accepted as"
    PROJECT ||--o| ENGAGEMENT : "leads to"
    ENGAGEMENT ||--o{ MILESTONE : contains
    USER ||--o| AVAILABILITY : sets
    PROJECT {
        uuid id PK
        uuid client_id FK
        string title
        string status
    }
    PROPOSAL {
        uuid id PK
        uuid project_id FK
        uuid freelancer_id FK
        string status
    }
    MILESTONE {
        uuid id PK
        uuid engagement_id FK
        string status
        string simulated_payment_status
    }
```

## U Learn

```mermaid
erDiagram
    LEARNING_CATEGORY ||--o{ LEARNING_RESOURCE : groups
    USER ||--o{ LEARNING_RESOURCE : publishes
    USER ||--o{ SAVED_RESOURCE : saves
    LEARNING_RESOURCE ||--o{ SAVED_RESOURCE : "saved as"
    LEARNING_RESOURCE {
        uuid id PK
        uuid publisher_id FK
        uuid category_id FK
        string title
        string source_url
        string status
    }
```

## Jobs

```mermaid
erDiagram
    EMPLOYER ||--o{ JOB : offers
    EMPLOYER ||--o{ EMPLOYER_MEMBER : has
    USER ||--o{ EMPLOYER_MEMBER : "acts as recruiter"
    USER ||--o{ JOB : manages
    JOB ||--o{ JOB_SKILL : needs
    SKILL ||--o{ JOB_SKILL : "needed by"
    USER ||--o{ SAVED_JOB : saves
    JOB ||--o{ SAVED_JOB : "saved as"
    JOB ||--o{ JOB_APPLICATION : receives
    USER ||--o{ JOB_APPLICATION : submits
    JOB {
        uuid id PK
        uuid employer_id FK
        uuid recruiter_id FK
        string title
        string status
    }
    JOB_APPLICATION {
        uuid id PK
        uuid job_id FK
        uuid applicant_id FK
        json profile_snapshot
        string status
    }
```

## Chat and platform

```mermaid
erDiagram
    CONVERSATION ||--|{ CONVERSATION_PARTICIPANT : includes
    USER ||--o{ CONVERSATION_PARTICIPANT : joins
    CONVERSATION ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ AUDIT_EVENT : causes
    CONVERSATION {
        uuid id PK
        string context_type
        uuid context_id "Project or job ID, no foreign key"
    }
    MESSAGE {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        string body
        uuid client_message_id
    }
```

## Links between modules

| From | To | Kind | Checked by |
|---|---|---|---|
| Every module | `identity.user` | Foreign key | Database |
| ProjectSkill, JobSkill | `identity.skill` | Foreign key | Database |
| Post.resource_id | Learn | ID only | Learn module |
| Conversation.context_id | Freelancing or Jobs | ID only | Owning module |
| Notification and AuditEvent targets | Any | Type and ID only | Not enforced; history may outlive the item |

Entities planned for later: Permission, Consent, PrivacyPreference, PostMedia, Creator and ResourceInteraction.
