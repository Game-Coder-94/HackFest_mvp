# agents

from crewai.tools import tool
from typing import Union, List
from duckduckgo_search import DDGS
import requests
from bs4 import BeautifulSoup

import os
from dotenv import load_dotenv
from crewai import Agent, Task, Crew, Process, LLM
from crewai.tools import tool

from tools import hybrid_search, scrape_websites, verify_data

load_dotenv()

# Model loading (To be changed to APIs)
gemma_llm = LLM(
    model="ollama/gemma3:12b"
)

# 1. Researcher agent
researcher = Agent(
    role='Senior Research Analyst',
    goal='{topic} ke baare mein sirf internet se latest aur verified updates nikalna',
    backstory="""Aap ek strict researcher hain. Aap kabhi bhi apne mann se data nahi 
    banate. Aapka har ek point internet search results se hi aana chahiye.""",
    tools=[hybrid_search],
    llm=gemma_llm,
    verbose=True,
    allow_delegation=False,
    max_iter=3 # Taki search process focused rahe
)

# 2. Web Scraper agent
scraper_agent = Agent(
    role="Web Scraper Specialist",
    goal="From given URLs se clean aur useful data extract karna",
    backstory="""
    Aap ek expert scraper hain jo sirf useful content nikalte hain.
    Aap HTML noise remove karte hain aur sirf meaningful text return karte hain.
    """,
    tools=[scrape_websites],
    llm=gemma_llm,  # ya gemini_llm jo use kar rahe ho
    verbose=True,
    allow_delegation=False,
    max_iter=2
)

# 3. Verification agent
verifier_agent = Agent(
    role="Fact Verification Specialist",
    goal="Extract accurate and verified data from multiple web sources",
    backstory="""
    Aap ek expert fact-checker hain.
    Aapka kaam hai:
    - Multiple sources compare karna
    - Duplicate aur fake information remove karna
    - Conflicts identify karna
    - Sirf reliable information dena
    """,
    tools=[verify_data],
    llm=gemma_llm,  # ya gemini_llm jo use kar rahe ho
    verbose=True,
    allow_delegation=False
)

# 4. Reasoning agent
reasoning_agent = Agent(
    role="AI Decision Maker",
    goal="Final decision lena based on verification output",
    backstory="""
    Aap system ka final decision maker ho.

    Aapka kaam:
    - Verified output ko analyze karna
    - Confidence check karna
    - Decide karna:
        Accept answer
        OR Re-search required

    Aap logical aur strict ho.
    """,
    llm=gemma_llm,  # ya gemini_llm
    verbose=True,
    allow_delegation=False
)