# Pipeline

from crewai.tools import tool
from typing import Union, List
from duckduckgo_search import DDGS
import requests
from bs4 import BeautifulSoup

import os
from dotenv import load_dotenv
from crewai import Agent, Task, Crew, Process, LLM
from crewai.tools import tool

from agents import researcher, scraper_agent, verifier_agent, reasoning_agent

def run_pipeline(query: str):

    # 1. Researcher task
    research_task = Task(
        description="""
        1. Use the search tool to find information about '{topic}'.
        2. STRICT RULE: You MUST call the search tool.
        3. Extract ONLY the top 5 relevant URLs.
        4. DO NOT summarize.
        5. DO NOT add any explanation.

        🚨 OUTPUT RULE (VERY IMPORTANT):
        - Return a Python list of URLs
        - Each item must be a string
        - Example format:
        ["https://example1.com", "https://example2.com"]

        - Do NOT return text
        - Do NOT use new lines
        - Do NOT explain anything
        """,
        expected_output="""
        A Python list of 4-5 URLs as strings.
        Example:
        ["url1", "url2", "url3"]
        """,
        agent=researcher
    )

    # 2. Web Scraper task
    scraper_task = Task(
        description="""
        You are given a list of URLs.

        URLs:
        {input}

        1. Must use the Web Scraper Tool to extract content from each URL.
        2. Clean the data and remove unnecessary text.
        3. Return structured content for further processing.

        🚨 STRICT RULE:
        - You MUST call the Web Scraper Tool
        - If you do NOT call the tool → output is INVALID

        Steps:
        1. Call the Web Scraper Tool
        2. Pass all URLs to it
        3. Return the scraped content

        IMPORTANT:
        - Do NOT skip any URL
        - Do NOT add fake data
        """,
        expected_output="""
        Clean extracted content from all URLs, structured with:
        URL:
        Content:
        """,
        agent=scraper_agent
    )

    # 3. Verification task
    verifier_task = Task(
        description="""
    You are given scraped content from multiple websites.

    🚨 CRITICAL RULES (MUST FOLLOW):
    - You MUST use the "Verification Tool"
    - You are NOT allowed to generate a final answer without calling the tool
    - If you skip the tool, your answer is INVALID
    - DO NOT explain anything before using the tool

    🚨 MANDATORY ACTION STEPS:
    1. Immediately call the "Verification Tool"
    2. Pass ALL the provided scraped content as input
    3. Wait for the tool response
    4. Return ONLY the tool output as final answer

    🚨 STRICT RESTRICTIONS:
    - DO NOT summarize on your own
    - DO NOT use your own knowledge
    - DO NOT modify tool output
    - DO NOT skip any content
    - DO NOT hallucinate

    🚨 INPUT DATA:
    {input}

    🚨 FINAL OUTPUT RULE:
    Your final answer MUST be EXACTLY the output returned by the tool.
    Nothing extra. Nothing less.

    If you do not follow these rules, your answer is WRONG.
    """,

        expected_output="""
    Exact output from Verification Tool:
    - Verified Answer:
    ...

    - Conflicts:
    ...

    - Confidence:
    Low / Mid / High

    - Reason:
    ...
    """,

        agent=verifier_agent
    )

    # 4. Reasoning task
    reasoning_task = Task(
        description="""
    You are given verified output.

    INPUT:
    {input}

    TASK:
    1. Analyze the verified answer
    2. Check confidence level
    3. Check if conflicts are serious
    4. Decide final action

    DECISION RULES:
    - High confidence → Accept
    - Medium → Accept with caution
    - Low → Re-search required

    OUTPUT FORMAT:

    Final Decision:
    Accept / Accept with Caution / Re-search Required

    Final Answer:
    ...

    Confidence Level:
    ...

    Reason:
    ...
    """,
        expected_output="""
    Decision + Final Answer + Confidence + Reason
    """,
        agent=reasoning_agent
    )

    # Crew formation
    my_crew = Crew(
        agents=[researcher, scraper_agent, verifier_agent, reasoning_agent],
        tasks=[research_task, scraper_task, verifier_task, reasoning_task],
        process=Process.sequential,
        verbose=True,
        memory=False
    )

    # Execution
    try:
        # Input data here:
        result = my_crew.kickoff(inputs={'topic': query, 'input':''})
        
        print("\n\n" + "#"*30)
        print("## RESEARCH COMPLETE ##")
        print("#"*30 + "\n")
        print("Note: Data has been saved to 'final_research_report.txt'")

        return result
        
    except Exception as e:
        print(f"\nOops! Error: {e}")
        return e