"""Delphi Evidence API client.

delphi-evidence-agent 的命令行与库客户端，仅使用 Python 标准库，
无需安装第三方依赖即可运行（Python 3.10+）。

功能：
    1. 读取 Delphi 预测市场列表与单个市场详情（markets）；
    2. 创建证据挖掘任务并查询任务状态；
    3. 向指定市场提交结构化证据（submit evidence）；
    4. 查询证据提交结果 / 回执状态（result）。

配置（环境变量）：
    DELPHI_API_BASE_URL   API 基础地址，例如 https://api.example.com
    DELPHI_API_KEY        API 密钥（也兼容 DELPHI_AGENT_API_KEY）

注意：本文件实现的是 README 中约定的接口设计。接入真实 Delphi 服务时，
请将 DELPHI_API_BASE_URL 设置为平台实际部署地址，并以官方文档为准
核对路径与字段。切勿把真实密钥硬编码进代码或提交到仓库。

示例：
    export DELPHI_API_BASE_URL="https://api.example.com"
    export DELPHI_API_KEY="<YOUR_API_KEY>"

    python main.py markets --status open --limit 20
    python main.py market delphi-market-123
    python main.py submit --market-id delphi-market-123 --conclusion Yes \\
        --summary "官方已发布公告确认该事件发生。" \\
        --source-url "https://example.com/official-announcement" \\
        --source-name "官方公告" --confidence 0.95
    python main.py result rcpt_01JXYZ
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from typing import Any

__all__ = ["DelphiEvidenceClient", "DelphiAPIError", "EvidenceItem", "main"]

DEFAULT_TIMEOUT = 30
USER_AGENT = "delphi-evidence-agent/0.1.0"


class DelphiAPIError(RuntimeError):
    """API 请求失败时抛出的异常，携带 HTTP 状态码与响应内容。"""

    def __init__(self, message: str, status: int | None = None, body: str = "") -> None:
        super().__init__(message)
        self.status = status
        self.body = body


@dataclass
class EvidenceItem:
    """单条证据：原始来源链接是必填项，截图不能替代原始来源。"""

    source_url: str
    source_name: str = ""
    published_at: str = ""
    quote: str = ""
    confidence: float = 0.5

    def validate(self) -> None:
        parsed = urllib.parse.urlparse(self.source_url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(f"证据来源链接无效: {self.source_url!r}")
        if not 0.0 <= self.confidence <= 1.0:
            raise ValueError(f"置信度必须在 0 到 1 之间，收到: {self.confidence}")

    def to_dict(self) -> dict[str, Any]:
        self.validate()
        data: dict[str, Any] = {
            "source_url": self.source_url,
            "confidence": self.confidence,
        }
        if self.source_name:
            data["source_name"] = self.source_name
        if self.published_at:
            data["published_at"] = self.published_at
        if self.quote:
            data["quote"] = self.quote
        return data


@dataclass
class DelphiEvidenceClient:
    """Delphi Evidence API 客户端。

    参数：
        base_url: API 基础地址；缺省读取环境变量 DELPHI_API_BASE_URL。
        api_key:  API 密钥；缺省读取 DELPHI_API_KEY / DELPHI_AGENT_API_KEY。
        timeout:  单次请求超时秒数。
    """

    base_url: str = ""
    api_key: str = ""
    timeout: int = DEFAULT_TIMEOUT
    _opener: Any = field(default=None, repr=False, compare=False)

    def __post_init__(self) -> None:
        self.base_url = (self.base_url or os.environ.get("DELPHI_API_BASE_URL", "")).rstrip("/")
        self.api_key = (
            self.api_key
            or os.environ.get("DELPHI_API_KEY", "")
            or os.environ.get("DELPHI_AGENT_API_KEY", "")
        )
        if not self.base_url:
            raise ValueError(
                "未配置 API 地址：请设置环境变量 DELPHI_API_BASE_URL，"
                "或在构造客户端时传入 base_url。"
            )
        parsed = urllib.parse.urlparse(self.base_url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError(f"API 地址无效: {self.base_url!r}")

    def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        payload: dict[str, Any] | None = None,
    ) -> Any:
        url = f"{self.base_url}{path}"
        if params:
            clean = {k: v for k, v in params.items() if v is not None}
            if clean:
                url = f"{url}?{urllib.parse.urlencode(clean)}"
        body = None
        headers = {"Accept": "application/json", "User-Agent": USER_AGENT}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        if payload is not None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(url, data=body, headers=headers, method=method)
        opener = self._opener or urllib.request.urlopen
        try:
            with opener(request, timeout=self.timeout) as response:
                raw = response.read().decode("utf-8")
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace") if exc.fp else ""
            raise DelphiAPIError(
                f"API 请求失败: {method} {path} 返回 HTTP {exc.code}",
                status=exc.code,
                body=detail,
            ) from exc
        except urllib.error.URLError as exc:
            raise DelphiAPIError(f"无法连接 API 服务 {self.base_url}: {exc.reason}") from exc
        if not raw.strip():
            return {}
        try:
            return json.loads(raw)
        except json.JSONDecodeError as exc:
            raise DelphiAPIError(f"API 返回了非 JSON 内容: {raw[:200]!r}") from exc

    def list_markets(
        self,
        *,
        status: str | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> Any:
        """读取预测市场列表，可按状态过滤并分页。"""
        if limit <= 0:
            raise ValueError("limit 必须为正整数")
        if offset < 0:
            raise ValueError("offset 不能为负数")
        return self._request(
            "GET",
            "/api/v1/markets",
            params={"status": status, "limit": limit, "offset": offset},
        )

    def get_market(self, market_id: str) -> Any:
        """读取单个市场的详情（问题、结算条件、截止时间、结果选项）。"""
        if not market_id.strip():
            raise ValueError("market_id 不能为空")
        quoted = urllib.parse.quote(market_id, safe="")
        return self._request("GET", f"/api/v1/markets/{quoted}")

    def create_task(
        self,
        *,
        market_id: str,
        question: str,
        resolution_criteria: str = "",
        deadline: str = "",
        outcomes: list[str] | None = None,
    ) -> Any:
        """为指定市场创建证据挖掘任务，返回包含 task_id 的响应。"""
        if not market_id.strip() or not question.strip():
            raise ValueError("market_id 与 question 不能为空")
        payload: dict[str, Any] = {"market_id": market_id, "question": question}
        if resolution_criteria:
            payload["resolution_criteria"] = resolution_criteria
        if deadline:
            payload["deadline"] = deadline
        if outcomes:
            payload["outcomes"] = outcomes
        return self._request("POST", "/api/v1/tasks", payload=payload)

    def get_task(self, task_id: str) -> Any:
        """查询证据挖掘任务的状态与已收集的证据结果。"""
        if not task_id.strip():
            raise ValueError("task_id 不能为空")
        quoted = urllib.parse.quote(task_id, safe="")
        return self._request("GET", f"/api/v1/tasks/{quoted}")

    def submit_evidence(
        self,
        *,
        market_id: str,
        conclusion: str,
        summary: str,
        evidence: list[EvidenceItem],
        task_id: str = "",
    ) -> Any:
        """向指定市场提交结构化证据，返回包含 receipt_id 的回执。

        conclusion 应与市场的结果选项之一对应；evidence 至少包含一条，
        且每条证据必须提供可公开访问的原始来源链接。
        """
        if not market_id.strip():
            raise ValueError("market_id 不能为空")
        if not conclusion.strip() or not summary.strip():
            raise ValueError("conclusion 与 summary 不能为空")
        if not evidence:
            raise ValueError("至少需要提交一条证据")
        payload: dict[str, Any] = {
            "market_id": market_id,
            "conclusion": conclusion,
            "summary": summary,
            "evidence": [item.to_dict() for item in evidence],
        }
        if task_id:
            payload["task_id"] = task_id
        return self._request("POST", "/api/v1/evidence", payload=payload)

    def get_result(self, receipt_id: str) -> Any:
        """按回执 ID 查询证据提交结果（accepted / pending / rejected 等）。"""
        if not receipt_id.strip():
            raise ValueError("receipt_id 不能为空")
        quoted = urllib.parse.quote(receipt_id, safe="")
        return self._request("GET", f"/api/v1/evidence/{quoted}")

    def list_evidence(self, market_id: str, *, limit: int = 20, offset: int = 0) -> Any:
        """列出某市场已提交的证据记录。"""
        if not market_id.strip():
            raise ValueError("market_id 不能为空")
        quoted = urllib.parse.quote(market_id, safe="")
        return self._request(
            "GET",
            f"/api/v1/markets/{quoted}/evidence",
            params={"limit": limit, "offset": offset},
        )


def _print_json(data: Any) -> None:
    print(json.dumps(data, ensure_ascii=False, indent=2))


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="delphi-evidence-agent",
        description="Delphi 预测市场证据挖掘 Agent 客户端：读 markets、提交证据、查结果。",
    )
    parser.add_argument("--base-url", default="", help="API 基础地址（缺省读 DELPHI_API_BASE_URL）")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT, help="请求超时秒数")
    sub = parser.add_subparsers(dest="command", required=True)

    p_markets = sub.add_parser("markets", help="读取市场列表")
    p_markets.add_argument("--status", default=None, help="按状态过滤，如 open / closed")
    p_markets.add_argument("--limit", type=int, default=20)
    p_markets.add_argument("--offset", type=int, default=0)

    p_market = sub.add_parser("market", help="读取单个市场详情")
    p_market.add_argument("market_id")

    p_task = sub.add_parser("create-task", help="创建证据挖掘任务")
    p_task.add_argument("--market-id", required=True)
    p_task.add_argument("--question", required=True)
    p_task.add_argument("--resolution-criteria", default="")
    p_task.add_argument("--deadline", default="", help="ISO 8601 时间，如 2026-12-31T23:59:59Z")
    p_task.add_argument("--outcomes", nargs="*", default=None, help="结果选项，如 Yes No")

    p_get_task = sub.add_parser("task", help="查询任务状态与证据结果")
    p_get_task.add_argument("task_id")

    p_submit = sub.add_parser("submit", help="提交结构化证据")
    p_submit.add_argument("--market-id", required=True)
    p_submit.add_argument("--conclusion", required=True, help="证据支持的结论，如 Yes / No")
    p_submit.add_argument("--summary", required=True, help="证据摘要")
    p_submit.add_argument("--source-url", required=True, help="证据原始来源链接")
    p_submit.add_argument("--source-name", default="")
    p_submit.add_argument("--published-at", default="", help="来源发布时间（ISO 8601）")
    p_submit.add_argument("--quote", default="", help="与结算条件直接相关的原文摘录")
    p_submit.add_argument("--confidence", type=float, default=0.5, help="置信度 0-1")
    p_submit.add_argument("--task-id", default="")

    p_result = sub.add_parser("result", help="按回执 ID 查询提交结果")
    p_result.add_argument("receipt_id")

    p_evidence = sub.add_parser("evidence", help="列出某市场已提交的证据")
    p_evidence.add_argument("market_id")
    p_evidence.add_argument("--limit", type=int, default=20)
    p_evidence.add_argument("--offset", type=int, default=0)

    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        client = DelphiEvidenceClient(base_url=args.base_url, timeout=args.timeout)
        if args.command == "markets":
            data = client.list_markets(status=args.status, limit=args.limit, offset=args.offset)
        elif args.command == "market":
            data = client.get_market(args.market_id)
        elif args.command == "create-task":
            data = client.create_task(
                market_id=args.market_id,
                question=args.question,
                resolution_criteria=args.resolution_criteria,
                deadline=args.deadline,
                outcomes=args.outcomes,
            )
        elif args.command == "task":
            data = client.get_task(args.task_id)
        elif args.command == "submit":
            data = client.submit_evidence(
                market_id=args.market_id,
                conclusion=args.conclusion,
                summary=args.summary,
                task_id=args.task_id,
                evidence=[
                    EvidenceItem(
                        source_url=args.source_url,
                        source_name=args.source_name,
                        published_at=args.published_at,
                        quote=args.quote,
                        confidence=args.confidence,
                    )
                ],
            )
        elif args.command == "result":
            data = client.get_result(args.receipt_id)
        elif args.command == "evidence":
            data = client.list_evidence(args.market_id, limit=args.limit, offset=args.offset)
        else:
            raise ValueError(f"未知命令: {args.command}")
    except (DelphiAPIError, ValueError) as exc:
        print(f"错误: {exc}", file=sys.stderr)
        if isinstance(exc, DelphiAPIError) and exc.body:
            print(exc.body, file=sys.stderr)
        return 1
    _print_json(data)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
