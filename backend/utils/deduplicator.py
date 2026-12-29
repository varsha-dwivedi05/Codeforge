def deduplicate_issues(issues: list) -> list:
    seen = {}
    for issue in issues:
        cwe = (issue.get("cwe_reference") or "").strip().lower()
        title = (issue.get("title") or "Unknown").strip().lower()
        line = issue.get("line_number") or issue.get("line_start") or 0
        agent = issue.get("agent_name", "unknown")

        # Deduplicate by (CWE, line) when CWE exists, otherwise (normalized title, line)
        key = f"cwe:{cwe}:{line}" if cwe and line else f"title:{title}:{line}"

        if key in seen:
            seen[key]["agents_count"] = seen[key].get("agents_count", 1) + 1
            current_conf = float(seen[key].get("confidence", 0.7))
            new_conf = float(issue.get("confidence", 0.7))
            seen[key]["confidence"] = round(min(0.95, max(current_conf, new_conf) + 0.08), 2)
            agents = [a.strip() for a in seen[key].get("agent_name", "").split(",") if a.strip()]
            if agent not in agents:
                agents.append(agent)
                seen[key]["agent_name"] = ",".join(agents)
        else:
            issue["agents_count"] = issue.get("agents_count", 1)
            issue.setdefault("confidence", 0.7)
            seen[key] = issue

    return list(seen.values())
