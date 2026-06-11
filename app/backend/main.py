import os
import json
from typing import Optional
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.serving import ChatMessage, ChatMessageRole

# Create separate FastAPI apps for API and UI
api_app = FastAPI(title="Logistics AI Backend API")
app = FastAPI(title="Logistics Demo App")

# CORS configuration for local development and Databricks Apps
api_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Get model endpoint from environment variable
MODEL_ENDPOINT = os.getenv("DATABRICKS_MODEL_ENDPOINT", "databricks-gpt-oss-20b")

# Get CLI profile name from environment variable (defaults to DEFAULT if not set)
CLI_PROFILE = os.getenv("DATABRICKS_CLI_PROFILE", "DEFAULT")

# Initialize Databricks client
# This works both locally (with CLI OAuth) and in Databricks Apps (with automatic auth)
workspace_client = None

def get_databricks_client() -> Optional[WorkspaceClient]:
    """Get or create a Databricks client with proper authentication handling"""
    global workspace_client
    
    # Check if we're in a Databricks Apps environment
    is_databricks_app = os.getenv('DATABRICKS_APP_NAME') is not None
    
    if is_databricks_app:
        # In Databricks Apps - use app service principal
        if workspace_client is None:
            try:
                workspace_client = WorkspaceClient()
                current_user = workspace_client.current_user.me()
                print(f"✓ Connected to Databricks as: {current_user.user_name}")
            except Exception as e:
                print(f"⚠ Warning: Could not initialize Databricks client: {e}")
                return None
        return workspace_client
    else:
        # Local development - use CLI authentication with specific profile
        # Clear app-specific environment variables that might interfere with CLI auth
        original_host = os.environ.get('DATABRICKS_HOST')
        original_client_id = os.environ.get('DATABRICKS_CLIENT_ID')
        original_client_secret = os.environ.get('DATABRICKS_CLIENT_SECRET')
        
        try:
            # Temporarily remove these to force CLI auth
            if 'DATABRICKS_HOST' in os.environ:
                del os.environ['DATABRICKS_HOST']
            if 'DATABRICKS_CLIENT_ID' in os.environ:
                del os.environ['DATABRICKS_CLIENT_ID']
            if 'DATABRICKS_CLIENT_SECRET' in os.environ:
                del os.environ['DATABRICKS_CLIENT_SECRET']
            
            # Use specific profile if set, otherwise use default CLI config
            cli_client = WorkspaceClient(profile=CLI_PROFILE)
            
            # Test the connection and get workspace info
            try:
                current_user = cli_client.current_user.me()
                print(f"✓ Using CLI authentication with profile: {CLI_PROFILE}")
                print(f"✓ Connected as: {current_user.user_name}")
                print(f"✓ Using model endpoint: {MODEL_ENDPOINT}")
            except Exception as test_error:
                print(f"⚠ Warning: CLI profile '{CLI_PROFILE}' may be invalid: {test_error}")
                print(f"⚠ Available profiles: Run 'databricks auth profiles' to see valid profiles")
                return None
            
            return cli_client
            
        except Exception as e:
            print(f"⚠ Warning: Could not initialize CLI client with profile '{CLI_PROFILE}': {e}")
            print(f"⚠ Please run 'databricks auth login' if you haven't already")
            print(f"⚠ Or set DATABRICKS_CLI_PROFILE environment variable to a valid profile name")
            return None
        finally:
            # Restore original environment variables
            if original_host:
                os.environ['DATABRICKS_HOST'] = original_host
            if original_client_id:
                os.environ['DATABRICKS_CLIENT_ID'] = original_client_id
            if original_client_secret:
                os.environ['DATABRICKS_CLIENT_SECRET'] = original_client_secret


class CustomerUpdateRequest(BaseModel):
    customerName: str
    laneId: str
    strategy: dict
    incidentSummary: str
    customer: Optional[dict] = None
    incident: Optional[dict] = None


class CustomerUpdateResponse(BaseModel):
    message: str
    source: str  # "databricks" or "fallback"


class ChatRequest(BaseModel):
    message: str
    context: Optional[dict] = None  # Context about the incident/lane
    history: Optional[list] = None  # Previous messages in the conversation


class ChatResponse(BaseModel):
    message: str
    source: str


def build_prompt(payload: CustomerUpdateRequest) -> str:
    """Build a detailed prompt for the model to generate a customer update message."""
    
    # Extract key information
    strategy_name = payload.strategy.get("strategy", "alternative route")
    delta_eta = payload.strategy.get("deltaETAminutes", 0)
    improved = delta_eta < 0
    impact_text = f"improved ETA by {abs(delta_eta)} minutes" if improved else f"+{delta_eta} minutes"
    
    # Build incident context
    incident_context = ""
    if payload.incident:
        incident_type = payload.incident.get("type", "").replace("_", " ").title()
        incident_ref = payload.incident.get("ref", "")
        incident_cause = payload.incident.get("cause", "")
        incident_impact = payload.incident.get("impactMinutes", 0)
        confidence = payload.incident.get("confidence", 0)
        
        incident_context = f"""
Incident Details:
- Type: {incident_type}
- Reference: {incident_ref}
- Root Cause: {incident_cause}
- Original Impact: {incident_impact} minutes
- Detection Confidence: {int(confidence * 100)}%
"""
    
    # Build customer context
    customer_context = ""
    if payload.customer and payload.customer.get("recentInteractions"):
        interactions = payload.customer.get("recentInteractions", [])[:2]
        if interactions:
            customer_context = "\n\nRecent Customer Interactions:\n"
            for i, interaction in enumerate(interactions, 1):
                customer_context += f"[{i}] {interaction.get('type', '').title()} on {interaction.get('date', '')}: {interaction.get('summary', '')}\n"
    
    prompt = f"""You are a professional logistics operations assistant. Generate a clear, factual customer update email about a shipment disruption and rerouting action.

Context:
- Customer: {payload.customerName}
- Lane: {payload.laneId}
- Incident: {payload.incidentSummary}
- Reroute Strategy: {strategy_name}
- Impact: {impact_text}
{incident_context}
{customer_context}

Requirements:
1. Write a professional email with subject line and body
2. Be proactive and reassuring
3. Include specific details from the incident and reroute solution
4. If customer history shows preference for proactive communication, acknowledge that
5. Offer continued monitoring and support
6. Use a factual, professional tone - no chatbot-like language
7. Include the incident details section
8. If there are recent interactions, reference them appropriately and include citations at the end
9. Format exactly like a real operations team email

Generate ONLY the email content. Do not include any preambles, explanations, or chatbot-like responses. Start directly with the subject line."""

    return prompt


def call_databricks_model(prompt: str) -> str:
    """Call the Databricks foundation model serving endpoint."""
    
    client = get_databricks_client()
    if not client:
        raise Exception("Databricks client not initialized")
    
    try:
        # Call the model using the Databricks SDK
        response = client.serving_endpoints.query(
            name=MODEL_ENDPOINT,
            messages=[
                ChatMessage(
                    role=ChatMessageRole.USER,
                    content=prompt
                )
            ],
            max_tokens=1000,
            temperature=0.3,  # Lower temperature for more factual output
        )
        
        # Extract the response text
        if response.choices and len(response.choices) > 0:
            message_content = response.choices[0].message.content
            
            # Handle structured content (list of content blocks)
            if isinstance(message_content, list):
                # Extract text from content blocks
                text_parts = []
                for block in message_content:
                    if isinstance(block, dict):
                        if block.get('type') == 'text' and 'text' in block:
                            text_parts.append(block['text'])
                        elif 'text' in block:
                            text_parts.append(block['text'])
                return '\n'.join(text_parts) if text_parts else str(message_content)
            else:
                # Simple string content
                return message_content
        else:
            raise Exception("No response from model")
            
    except Exception as e:
        print(f"Error calling Databricks model: {e}")
        raise


def generate_fallback_message(payload: CustomerUpdateRequest) -> str:
    """Generate a fallback message using the original logic."""
    
    strategy_name = payload.strategy.get("strategy", "alternative route")
    delta_eta = payload.strategy.get("deltaETAminutes", 0)
    improved = delta_eta < 0
    impact_text = f"improved ETA by {abs(delta_eta)} minutes" if improved else f"+{delta_eta} minutes"
    
    # Build personalized context
    personalized_context = ""
    if payload.customer and payload.customer.get("recentInteractions"):
        interactions = payload.customer.get("recentInteractions", [])[:2]
        has_proactive = any(
            "proactive" in interaction.get("tags", [])
            for interaction in interactions
        )
        needs_phone = any(
            "phone-preferred" in interaction.get("tags", []) or "critical-issues" in interaction.get("tags", [])
            for interaction in interactions
        )
        
        if has_proactive:
            personalized_context = "\nConsistent with your preference for proactive alerts, we're reaching out immediately to keep you informed."
        
        if needs_phone and not improved:
            personalized_context += "\nGiven the time-sensitive nature, our team is standing by for a call if you need one."
    
    # Build incident context
    incident_context = ""
    if payload.incident:
        incident_type = payload.incident.get("type", "").replace("_", " ").title()
        incident_ref = payload.incident.get("ref", "")
        incident_cause = payload.incident.get("cause", "")
        incident_impact = payload.incident.get("impactMinutes", 0)
        confidence = payload.incident.get("confidence", 0)
        
        incident_context = f"""

Incident Details:
• Type: {incident_type}
• Reference: {incident_ref}
• Root Cause: {incident_cause}
• Original Impact: {incident_impact} minutes
• Detection Confidence: {int(confidence * 100)}%"""
    
    # Build citations
    citations_section = ""
    if payload.customer and payload.customer.get("recentInteractions"):
        interactions = payload.customer.get("recentInteractions", [])[:2]
        if interactions:
            citations = []
            for i, interaction in enumerate(interactions, 1):
                citations.append(
                    f"[{i}] {interaction.get('type', '').title()} on {interaction.get('date', '')}: {interaction.get('summary', '')}"
                )
            
            citations_section = "\n\n---\n\nContext from Recent Interactions:\n" + "\n".join(citations)
    
    message = f"""Subject: Proactive update on your priority shipments ({payload.laneId})

Hi {payload.customerName},

We detected a disruption on {payload.laneId} ({payload.incidentSummary}). To protect your urgent deliveries,
we've proactively re-routed via {strategy_name}.{personalized_context}

• Estimated impact: {impact_text}
• Your shipments remain prioritized end-to-end
• Reroute automatically triggered by our network AI
{incident_context}

We'll continue to monitor until delivery is complete. If you'd like a live view or a call,
reply here and we'll set it up immediately.
{citations_section}

Thank you for your partnership,
Network Operations Center"""
    
    return message


@api_app.get("/health")
async def health():
    """Health check endpoint for the API"""
    client = get_databricks_client()
    return {
        "status": "ok",
        "service": "Logistics AI Backend",
        "model_endpoint": MODEL_ENDPOINT,
        "databricks_connected": client is not None,
        "auth_mode": "databricks_app" if os.getenv('DATABRICKS_APP_NAME') else "cli"
    }


@api_app.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    """Chat with the Databricks AI about incidents and root cause analysis."""
    
    try:
        # Get Databricks client (CLI for local dev, service principal for Databricks Apps)
        client = get_databricks_client()
        
        # Try to call the Databricks model
        if client:
            # Build context-aware prompt
            context_prompt = ""
            if request.context:
                incident = request.context.get("incident", {})
                lane = request.context.get("lane", {})
                
                if incident:
                    context_prompt = f"""You are an AI assistant helping with logistics operations root cause analysis.

Current Incident Context:
- Lane: {lane.get('id', 'N/A')}
- Type: {incident.get('type', '').replace('_', ' ').title()}
- Reference: {incident.get('ref', 'N/A')}
- Cause: {incident.get('cause', 'N/A')}
- Impact: {incident.get('impactMinutes', 'N/A')} minutes
- Confidence: {incident.get('confidence', 0) * 100:.0f}%

Provide helpful, concise, and factual responses about this incident, potential solutions, or related operational questions. Be professional and focus on logistics operations management.

User question: {request.message}"""
                else:
                    context_prompt = f"""You are an AI assistant helping with logistics operations and root cause analysis.

User question: {request.message}"""
            else:
                context_prompt = request.message
            
            # Call the model
            response = client.serving_endpoints.query(
                name=MODEL_ENDPOINT,
                messages=[
                    ChatMessage(
                        role=ChatMessageRole.USER,
                        content=context_prompt
                    )
                ],
                max_tokens=2000,
                temperature=0.5,
            )
            
            # Extract the response text
            if response.choices and len(response.choices) > 0:
                message_content = response.choices[0].message.content
                
                # Handle structured content (list of content blocks)
                if isinstance(message_content, list):
                    # Extract text from content blocks
                    text_parts = []
                    for block in message_content:
                        if isinstance(block, dict):
                            if block.get('type') == 'text' and 'text' in block:
                                text_parts.append(block['text'])
                            elif 'text' in block:
                                text_parts.append(block['text'])
                    message_text = '\n'.join(text_parts) if text_parts else str(message_content)
                else:
                    # Simple string content
                    message_text = message_content
                
                return ChatResponse(
                    message=message_text,
                    source="databricks"
                )
            else:
                raise Exception("No response from model")
                
        else:
            # Fallback response
            return ChatResponse(
                message="I'm currently unable to access the AI model. However, I can tell you that for most operational issues, it's important to review historical data, check for patterns, and consider both immediate fixes and long-term preventive measures.",
                source="fallback"
            )
    
    except Exception as e:
        print(f"Error in chat endpoint: {e}")
        return ChatResponse(
            message="I'm having trouble processing your request right now. Please try rephrasing your question or check back shortly.",
            source="fallback"
        )


@api_app.post("/generate-customer-update", response_model=CustomerUpdateResponse)
async def generate_customer_update(request: CustomerUpdateRequest):
    """Generate a customer update message using Databricks model with fallback."""
    
    try:
        # Get Databricks client (CLI for local dev, service principal for Databricks Apps)
        client = get_databricks_client()
        
        # Try to call the Databricks model
        if client:
            prompt = build_prompt(request)
            message = call_databricks_model(prompt)
            return CustomerUpdateResponse(
                message=message,
                source="databricks"
            )
        else:
            # Fallback to local generation
            message = generate_fallback_message(request)
            return CustomerUpdateResponse(
                message=message,
                source="fallback"
            )
    
    except Exception as e:
        print(f"Error generating with Databricks model: {e}")
        print("Falling back to local generation")
        
        # Fallback to local generation
        try:
            message = generate_fallback_message(request)
            return CustomerUpdateResponse(
                message=message,
                source="fallback"
            )
        except Exception as fallback_error:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate message: {str(fallback_error)}"
            )


# Mount the API app at /api prefix
app.mount("/api", api_app)

# Mount static files for the React frontend
# Check if dist directory exists (for production/Databricks deployment)
dist_path = Path(__file__).parent.parent / "dist"
if dist_path.exists():
    print(f"📦 Serving static files from: {dist_path}")
    app.mount("/", StaticFiles(directory=str(dist_path), html=True), name="static")
else:
    print(f"⚠️  No dist directory found at {dist_path}")
    print("   Run 'npm run build' to create production build")
    
    @app.get("/")
    async def dev_root():
        return {
            "message": "Development mode - frontend should be running on http://localhost:5173",
            "api_health": "http://localhost:8001/api/health",
            "api_docs": "http://localhost:8001/docs"
        }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8001"))
    uvicorn.run(app, host="0.0.0.0", port=port)

