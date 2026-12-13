"""AI Awaaz through its MCP server (https://app.aiawaaz.io/api/mcp), which every lifetime plan includes.
No API plan needed: the key comes from AI Awaaz -> MCP ("Connect AI"), sent as a Bearer token.
Secret: AIAWAAZ_MCP_KEY (GitHub secret; never printed).

  python tools/voices/aiawaaz_mcp.py --tools      # list the server's tools and their inputs (free)
"""
import json, os, sys, urllib.error, urllib.request

URL = "https://app.aiawaaz.io/api/mcp"


class MCPError(RuntimeError):
    pass


class Client:
    def __init__(self, key=None):
        self.key = (key or os.environ.get("AIAWAAZ_MCP_KEY", "")).strip()
        if not self.key:
            raise MCPError("AIAWAAZ_MCP_KEY not set")
        self.session = None
        self.n = 0
        self._rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                                 "clientInfo": {"name": "bean-studio", "version": "1.0"}})
        self._post({"jsonrpc": "2.0", "method": "notifications/initialized"}, expect=False)

    def _post(self, msg, expect=True, timeout=600):
        h = {"Authorization": "Bearer " + self.key, "Content-Type": "application/json",
             "Accept": "application/json, text/event-stream", "User-Agent": "bean-studio/1.0",
             "MCP-Protocol-Version": "2025-06-18"}
        if self.session:
            h["Mcp-Session-Id"] = self.session
        r = urllib.request.Request(URL, data=json.dumps(msg).encode(), method="POST", headers=h)
        try:
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                self.session = resp.headers.get("Mcp-Session-Id") or self.session
                body = resp.read().decode("utf-8", errors="replace")
                ctype = resp.headers.get("Content-Type", "")
        except urllib.error.HTTPError as e:
            raise MCPError(f"{msg.get('method')} -> {e.code}: {e.read()[:300].decode(errors='replace')}") from None
        if not expect:
            return None
        if "text/event-stream" in ctype:  # the answer is the last "data:" event that carries our id
            out = None
            for line in body.splitlines():
                if line.startswith("data:"):
                    try:
                        d = json.loads(line[5:].strip())
                    except ValueError:
                        continue
                    if d.get("id") == msg.get("id"):
                        out = d
            if out is None:
                raise MCPError(f"{msg.get('method')}: no answer in the event stream")
            return out
        return json.loads(body) if body.strip() else {}

    def _rpc(self, method, params=None):
        self.n += 1
        d = self._post({"jsonrpc": "2.0", "id": self.n, "method": method, "params": params or {}})
        if "error" in d:
            raise MCPError(f"{method}: {d['error'].get('message')}")
        return d.get("result", {})

    def tools(self):
        out, cursor = [], None
        while True:
            r = self._rpc("tools/list", {"cursor": cursor} if cursor else {})
            out += r.get("tools", [])
            cursor = r.get("nextCursor")
            if not cursor:
                return out

    def call(self, name, args):
        r = self._rpc("tools/call", {"name": name, "arguments": args})
        if r.get("isError"):
            raise MCPError(f"{name}: " + " ".join(c.get("text", "") for c in r.get("content", []))[:400])
        return r


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    if "--tools" in sys.argv:
        for t in Client().tools():
            props = (t.get("inputSchema") or {}).get("properties", {})
            print(f"\n## {t['name']}\n{(t.get('description') or '')[:500]}")
            for k, v in props.items():
                print(f"  - {k}: {v.get('type', '')} {('enum=' + str(v['enum'])) if 'enum' in v else ''} {(v.get('description') or '')[:160]}")
