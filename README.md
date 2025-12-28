# GitHub Issue Analyst

A serverless application that fetches GitHub issues, caches them locally, and uses LLMs to analyze them.

## Overview

This project implements a backend service architecture running entirely within the browser. It adheres to the requirement of providing two distinct "endpoints":

1.  **POST /scan**: Fetches open issues from a GitHub repository and caches them.
2.  **POST /analyze**: Retrieves cached issues and uses Google's Gemini LLM to analyze them based on a natural language prompt.

## How to Run

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Set API Key**:
    Ensure you have a Google Gemini API Key. Set it in your environment (or `.env` file) as:
    ```bash
    export API_KEY="your_google_ai_key"
    ```
    *Note: Since this runs in a frontend environment for demonstration, the build tool (e.g., Vite/Webpack) must expose this env var.*

3.  **Start the Server**:
    ```bash
    npm start
    ```
4.  **Usage**:
    *   Open the browser at `http://localhost:3000`.
    *   Use the UI controls to trigger the `/scan` and `/analyze` logic.
    *   Observe the JSON request/response logs in the "Terminal" panel on the right.

## Storage Choice: LocalStorage (JSON-like)

I chose **LocalStorage** (browser-based Key-Value store) for this implementation.

**Reasoning:**
*   **Availability**: It is native to the browser environment where this React app runs, requiring no external database setup (like SQLite) or file system access (like JSON files).
*   **Format**: It stores strings, making it trivial to serialize/deserialize JSON data, mimicking the "JSON file storage" option.
*   **Persistence**: Data persists across page reloads, satisfying the durability requirement better than purely in-memory storage.
*   **Simplicity**: It allows for immediate "caching" logic (`getItem`, `setItem`) without complex asynchronous setup.

*Trade-off*: Storage space is limited (usually ~5MB), so the app fetches a limited number of issues (50) to prevent overflow.

## Prompts Used

### 1. AI Coding Tools (Setup & Logic)
*   "Create a TypeScript interface for a GitHub Issue that includes id, title, body, and user."
*   "Write a function to fetch issues from GitHub API using fetch, handling 404 and rate limit errors."
*   "How do I use the new `@google/genai` SDK to generate text from a prompt?"

### 2. Design & Refinement
*   "Create a React component that looks like a terminal window to display JSON logs."
*   "How can I simulate a POST request delay in a React handler function?"

### 3. Final LLM Request Construction (Inside `/analyze`)
The actual prompt constructed in the code (`services/llm.ts`) is:

```javascript
`You are an expert software engineering assistant. 
You are analyzing open issues for the GitHub repository: ${repo}.
Your goal is to provide actionable insights, identify themes, and prioritize fixes based on the provided issues list.
Do not just list the issues; synthesize them.

Here is the data for the ${issues.length} most recent open issues:

${issuesContext}

User Analysis Request: "${userPrompt}"

Please provide the analysis in Markdown format.`
```
