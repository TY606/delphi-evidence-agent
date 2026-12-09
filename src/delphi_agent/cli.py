"""Command-line interface for the Delphi Evidence API client."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any

from .client import DEFAULT_TIMEOUT, DelphiAPIError, DelphiEvidenceClient, EvidenceItem

__all__ = ["build_parser", "main"]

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
