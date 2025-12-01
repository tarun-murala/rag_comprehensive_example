import os
import requests
import json
import logging

logger = logging.getLogger("rag_app")

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://host.docker.internal:11434")
LLM_MODEL = os.getenv("LLM_MODEL", "llama3")

def call_llm(prompt: str) -> str:
    payload = {
        "model": LLM_MODEL,
        "prompt": prompt,
        "stream": False
    }
    try:
        response = requests.post(f"{LLM_BASE_URL}/api/generate", json=payload)
        response.raise_for_status()
        return response.json().get("response", "")
    except Exception as e:
        logger.error(f"Eval LLM Error: {e}")
        return ""

def evaluate_faithfulness(context: str, answer: str) -> dict:
    logger.info("Evaluating Faithfulness")
    prompt = f"""You are an evaluation system. 
    Analyze if the following ANSWER is faithfully derived ONLY from the provided CONTEXT.
    
    CONTEXT:
    {context}
    
    ANSWER:
    {answer}
    
    Output JSON only: {{"score": 0.0 to 1.0, "reason": "short explanation"}}
    """
    response = call_llm(prompt)
    try:
        # Try to parse JSON, might need cleanup if LLM is chatty
        # Simple heuristic cleanup
        json_str = response.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0]
        elif "{" in json_str:
            json_str = "{" + json_str.split("{", 1)[1].rsplit("}", 1)[0] + "}"
            
        return json.loads(json_str)
    except Exception as e:
        logger.error(f"Failed to parse faithfulness result: {e}")
        return {"score": 0.0, "reason": "Failed to parse LLM response"}

def evaluate_completeness(query: str, answer: str) -> dict:
    logger.info("Evaluating Completeness")
    prompt = f"""You are an evaluation system.
    Analyze if the following ANSWER addresses ALL parts of the QUERY.
    Identify any missing information or unanswered sub-questions.
    
    QUERY:
    {query}
    
    ANSWER:
    {answer}
    
    Output JSON only: {{"score": 0.0 to 1.0, "reason": "short explanation identifying missing parts if any"}}
    """
    response = call_llm(prompt)
    try:
        json_str = response.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0]
        elif "{" in json_str:
            json_str = "{" + json_str.split("{", 1)[1].rsplit("}", 1)[0] + "}"
        return json.loads(json_str)
    except Exception as e:
        logger.error(f"Failed to parse completeness result: {e}")
        return {"score": 0.0, "reason": "Failed to parse LLM response"}

def evaluate_relevance(query: str, answer: str) -> dict:
    logger.info("Evaluating Relevance")
    prompt = f"""You are an evaluation system.
    Analyze if the following ANSWER is relevant and helpful for the QUERY.
    
    QUERY:
    {query}
    
    ANSWER:
    {answer}
    
    Output JSON only: {{"score": 0.0 to 1.0, "reason": "short explanation"}}
    """
    response = call_llm(prompt)
    try:
        json_str = response.strip()
        if "```json" in json_str:
            json_str = json_str.split("```json")[1].split("```")[0]
        elif "{" in json_str:
            json_str = "{" + json_str.split("{", 1)[1].rsplit("}", 1)[0] + "}"
        return json.loads(json_str)
    except:
        return {"score": 0.0, "reason": "Failed to parse LLM response"}
