# Technical Specifications and System Architecture: The Financial Concept Navigator MVP

## 1. System Overview and Architecture

The Financial Concept Navigator (FCN) MVP will be implemented as a modular learning platform integrated into the client portal. Its architecture is centered around a **Knowledge Graph** and a **Retrieval-Augmented Generation (RAG)** system to ensure personalized, accurate, and compliance-vetted educational content.

### High-Level Architecture Diagram (Conceptual)

| Component | Description | Technology (MVP Suggestion) |
| :--- | :--- | :--- |
| **Content Management System (CMS)** | Stores all educational assets (text, video links, deep-dive PDFs) and their metadata. | Existing CMS or a dedicated NoSQL DB (e.g., MongoDB) |
| **RAG Knowledge Base** | Vector store of all compliance-approved educational text content for AI querying. | Vector Database (e.g., Pinecone, Weaviate) |
| **Personalization Engine** | Tracks client knowledge, progress, and portfolio relevance to determine the next concept. | Graph Database (e.g., Neo4j) or Relational DB with a dedicated knowledge table. |
| **AI Core Service (RAG)** | Generates personalized, multi-modal explanations based on client context and RAG results. | Python/OpenAI API (or a fine-tuned open-source LLM) |
| **Client Portal Interface** | Presents the learning modules, search functionality, and concept explanations. | Existing Frontend Framework (React/Vue) |
| **Audit/Logging Service** | Records all client interactions, searches, and module completions for compliance and personalization. | ELK Stack (Elasticsearch, Logstash, Kibana) |

## 2. Core Component Specifications

### 2.1. RAG Knowledge Base and Content Structure

*   **Content Ingestion:** The system ingests all approved educational materials (whitepapers, articles, FAQs) and converts them into text chunks, which are then vectorized and stored in the RAG Knowledge Base.
*   **Content Metadata:** Each chunk must be tagged with metadata, including:
    *   **Concept Tag:** (e.g., "Diversification," "Inflation," "Asset Allocation").
    *   **Complexity Level:** (1: Beginner, 2: Intermediate, 3: Advanced).
    *   **Multi-Modal Links:** Pointers to the Simple Text, Video/Infographic, and Deep Dive assets in the CMS.

### 2.2. Personalization Engine (Knowledge Graph)

The Personalization Engine is crucial for adapting the learning path. It maintains a profile for each client based on three key data points:

| Data Point | Source | Function |
| :--- | :--- | :--- |
| **Knowledge Assessment Score** | Initial gamified quiz on financial literacy. | Sets the starting Complexity Level for the client. |
| **Portfolio Relevance** | Read-only access to client's Asset Allocation and Holdings. | Prioritizes concepts directly related to the client's investments (e.g., if the client holds bonds, "Inflation-Linked Bonds" is prioritized). |
| **Engagement History** | Data from the Audit/Logging Service (searches, module completions). | Determines the next concept in the learning path and adjusts the Complexity Level dynamically. |

### 2.3. AI Core Service (RAG Explainer Logic)

The AI Core Service is responsible for generating the personalized explanation in three steps:

1.  **Query Formulation:** When a client searches for a concept (e.g., "What is a Unit Trust?"), the AI Core receives the query and the client's current **Complexity Level** from the Personalization Engine.
2.  **RAG Retrieval:** The AI Core queries the RAG Knowledge Base, prioritizing content chunks that match the query *and* the client's Complexity Level.
3.  **Multi-Modal Output Generation:** The AI Core generates a concise, personalized explanation (Simple Text) and retrieves the corresponding links for the Video/Infographic and Deep Dive from the Content Metadata.

**Example Output Structure (JSON):**
```json
{
  "concept": "Unit Trust",
  "explanation_text": "A Unit Trust is like a shared investment pot...",
  "complexity_level": 1,
  "multi_modal_assets": {
    "simple_text": "Link to simple text explanation",
    "video_link": "Link to 60-second video on Unit Trusts",
    "deep_dive_link": "Link to full prospectus/whitepaper"
  },
  "compliance_source_id": "CMS-UT-001"
}
```

## 3. Security and Compliance Requirements

*   **Data Segregation:** Client-specific data (portfolio, engagement history) must be strictly segregated from the general RAG Knowledge Base.
*   **Compliance Vetting:** The RAG system's reliance on pre-vetted content is the primary compliance control, ensuring the **Educational Integrity** principle is met.
*   **Audit Trail:** The Audit/Logging Service must record the specific `compliance_source_id` for every explanation provided, allowing for a full regulatory audit of the content presented to the client.
