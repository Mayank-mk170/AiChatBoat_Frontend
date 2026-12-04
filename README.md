# NovaAI Chatbot Frontend

The user-facing web application for NovaAI, an AI-powered chatbot.

## Technology stack

-   React
-   Vite
-   Tailwind CSS
-   JavaScript / JSX
-   Axios and React Router
-   React Markdown and remark-gfm
-   Browser Web Speech APIs for voice input and output

## Implemented features

-   User registration and login
-   JWT-authenticated access
-   Responsive chat interface
-   Conversation list and history
-   Create, rename, search, and delete conversations
-   AI response streaming with Server-Sent Events (SSE)
-   WebSocket typing events
-   Stop-generation control
-   Regenerate and edit the latest user message
-   Copy assistant responses and code blocks
-   Markdown and code syntax highlighting
-   Like/dislike response feedback
-   Personalization settings: assistant name, response tone, response
    length
-   Dark/light theme
-   Browser speech-to-text and text-to-speech

## Prerequisites

-   Node.js and npm
-   NovaAI backend running locally or deployed

## Run locally

1.  Clone:

    ``` bash
    git clone <YOUR_CHATBOT_FRONTEND_REPOSITORY_URL>
    cd <CHATBOT_FRONTEND_REPOSITORY_FOLDER>
    ```

2.  Install:

    ``` bash
    npm install
    ```

3.  Create `.env` in the project root:

    ``` env
    VITE_API_BASE_URL=http://localhost:8080
    ```

4.  Start:

    ``` bash
    npm run dev
    ```

The current Vite setup uses `http://localhost:5173`.

## Production build

``` bash
npm run build
npm run preview
```

The build output is in `dist/`.

## Backend connection and security

`VITE_API_BASE_URL` must point to the backend origin. The backend must
allow the deployed frontend origin through CORS. Variables prefixed with
`VITE_` are exposed to browser code; never put private API keys or
database credentials in them.

## Deployment

This Vite application can be deployed as a static site (for example, on
Vercel). Set `VITE_API_BASE_URL` in the hosting provider's environment
variables to the deployed backend URL, then build and deploy.

## Status

The core user-facing chatbot features have been implemented. Verify
authentication, streaming, history, and voice behavior after deployment.

## License

Add a license before publicly distributing this project.
