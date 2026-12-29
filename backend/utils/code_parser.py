import re


def extract_code_excerpt(code: str, line_number: int, context_lines: int = 2) -> str:
    lines = code.split("\n")
    if line_number <= 0 or line_number > len(lines):
        return ""
    start = max(0, line_number - context_lines - 1)
    end = min(len(lines), line_number + context_lines)
    return "\n".join(lines[start:end])