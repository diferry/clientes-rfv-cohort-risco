"""Parametros de negocio lidos de config/negocio.toml (fonte unica para o Python e para o Power BI)."""

import tomllib
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parents[2] / "config" / "negocio.toml"


def carregar(arquivo: Path = ARQUIVO) -> dict:
    with open(arquivo, "rb") as f:
        c = tomllib.load(f)
    r = c["rfv"]
    if sorted(r["recencia_ate"]) != r["recencia_ate"] or len(r["recencia_ate"]) != 5:
        raise ValueError("rfv.recencia_ate: 5 cortes em ordem crescente (nota 5 a 1)")
    if sorted(r["frequencia_minima"], reverse=True) != r["frequencia_minima"] or len(r["frequencia_minima"]) != 5:
        raise ValueError("rfv.frequencia_minima: 5 minimos em ordem decrescente (nota 5 a 1)")
    if r["recuperavel_ate"] <= r["recencia_ate"][-1]:
        raise ValueError("rfv.recuperavel_ate deve passar do ultimo corte de recencia")
    k = c["campanha"]
    if not 0 < k["margem"] <= 1 or not 0 <= k["desconto"] < 1:
        raise ValueError("campanha.margem em (0, 1] e campanha.desconto em [0, 1)")
    return c


CFG = carregar()
