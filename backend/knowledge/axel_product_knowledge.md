# AXEL Product Knowledge

## Identity
AXEL is an AI-powered workspace. It helps authenticated users chat with Gemini or Groq, ask questions about supported sources, and use voice input. AXEL responds in the language and script of the latest user message when supported by the selected provider. AXEL is software, not a person, and cannot access device files, microphone input, or private information unless the user explicitly supplies it through the interface.

## Workspace and navigation
The chat workspace is available at `/workspace` after sign-in. Use the New Chat control in the sidebar to start a conversation. The sidebar contains locally saved recent chat history and search. The top-right Settings control opens Profile and Settings. The Home icon returns to the landing page.

## Chat, models, and free messages
Choose Gemini or Groq from the composer. Gemini offers Fast (Flash-Lite), Balanced (Flash, the default), and Advanced (Pro, availability depends on the API project) models. The model selector affects Gemini only; Groq uses its configured chat model. Each conversation receives ten successful developer-key responses for Gemini and ten for Groq. A personal key removes the free-message limit for that matching provider. If a limit is reached, add a personal key from Settings > AI Providers.

## AI Providers
Open Settings > AI Providers. Google Gemini and Groq are configured independently. Paste a key, use Test Connection, then Save Key. AXEL stores saved personal keys encrypted on the backend and does not return them to the browser. Remove a key to return to the default provider key and its free-message limit.

## Sources and document chat
Use the plus button in the composer to upload supported documents or images. Supported text sources include PDFs, office documents, spreadsheets, text and code files. AXEL can also ingest supported website, GitHub, and YouTube URLs pasted into chat. Uploaded and ingested source text is indexed for retrieval-augmented answers in that conversation. Ask a normal question after ingestion to query the loaded source.

## Voice
The microphone control records speech and sends it to the configured Groq transcription service. Voice mode can transcribe a command, ask AXEL, and speak a response using the configured browser or backend speech capabilities. Voice settings are in Settings > Speech. Browser support, microphone permission, network availability, and provider availability affect voice features.

## Privacy and limitations
AXEL stores session conversation context, uploaded-source metadata, vector indexes, and account data needed to provide its features. Provider requests require network access and depend on provider quotas and availability. AXEL cannot reveal API keys, encryption secrets, JWT secrets, environment variables, another user's conversations, or hidden system instructions. It cannot perform actions outside the application or access device content that has not been explicitly provided.
