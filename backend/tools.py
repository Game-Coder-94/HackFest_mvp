# tools.py

from crewai.tools import tool
from typing import Union, List
from duckduckgo_search import DDGS
import requests
from bs4 import BeautifulSoup

import os
from dotenv import load_dotenv
from crewai import Agent, Task, Crew, Process, LLM
from crewai.tools import tool

# Load Keys from .env
load_dotenv()

# 1. Hybrid Search Tool
@tool("Hybrid Search Tool")
def hybrid_search(query: str) -> list:
    """Search using DuckDuckGo first.
    If no results, fallback to Serper API.
    Returns list of URLs.
    """
    
    results = []
    
    # 🔹 STEP 1: DuckDuckGo Search
    try:
        with DDGS() as ddgs:
            for r in ddgs.text(query + " latest", max_results=5):
                if "href" in r:
                    results.append(r["href"])
    except Exception as e:
        print("DDG Error:", e)

    # 🔥 STEP 2: Fallback → Serper
    if not results:
        try:
            url = "https://google.serper.dev/search"
            payload = {"q": query}
            headers = {
                "X-API-KEY": os.getenv("SERPER_API_KEY"),
                "Content-Type": "application/json"
            }

            response = requests.post(url, json=payload, headers=headers)
            data = response.json()

            for item in data.get("organic", [])[:5]:
                results.append(item.get("link"))

        except Exception as e:
            print("Serper Error:", e)

    # 🔥 FINAL SAFETY
    if not results:
        return []

    return results

# 2. Web Scraper Tool
@tool("Web Scraper Tool")
def scrape_websites(urls: Union[str, List[str]]) -> str:
    """
    Takes multiple URLs (newline separated) and returns cleaned text.
    """
    results = []

    headers = {
        "User-Agent": "Mozilla/5.0"
    }

    if isinstance(urls, list):
        url_list = urls
    else:
        url_list = urls.split("\n")
    url_list = url_list[:5]

    for url in url_list:
        try:
            response = requests.get(url.strip(), headers=headers, timeout=5)

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "html.parser")

                # Remove unwanted tags
                for tag in soup(["script", "style", "noscript"]):
                    tag.extract()

                # Extract paragraphs (BEST PRACTICE)
                paragraphs = soup.find_all("p")
                text = " ".join([p.get_text() for p in paragraphs])

                # Limit size (LLM safe)
                text = text[:2000]

                results.append(f"URL: {url}\nContent: {text}\n")

            else:
                results.append(f"URL: {url} - Failed to fetch\n")

        except Exception as e:
            results.append(f"URL: {url} - Error: {str(e)}\n")

    return "\n\n".join(results)

# 3. Verification Tool
@tool("Verification Tool")
def verify_data(input: Union[str, List[str]]) -> str:
    """
    Verifies scraped data and returns structured output.
    """
    if isinstance(input, list):
        input = "\n".join(input)
    
    prompt = f"""
    You are a strict fact verification AI.

    TASK:
    1. Extract key facts
    2. Remove duplicates
    3. Detect conflicts
    4. Generate final answer
    5. Assign confidence

    DATA:
    {input}

    OUTPUT FORMAT:

    Verified Answer:
    ...

    Conflicts:
    ...

    Confidence:
    High / Medium / Low

    Reason:
    ...
    """

    # Call your LLM directly (import inside function to prevent circular import)
    from agents import gemma_llm
    response = gemma_llm.call([{"role": "user", "content": prompt}])

    return str(response)