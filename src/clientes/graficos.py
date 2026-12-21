"""Estilo comum dos graficos e gravacao das figuras usadas no README."""

from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import seaborn as sns

IMG = Path(__file__).resolve().parents[2] / "docs" / "img"
COR = {
    "principal": "#1f6f8b",
    "apoio": "#99a8b2",
    "alerta": "#c0504d",
    "bom": "#4f8a5b",
    "neutro": "#d9d9d9",
    "destaque": "#e0a030",
}
SITUACAO = {"novos": "#1f6f8b", "recorrentes": "#4f8a5b", "recuperados": "#e0a43a", "perdidos": "#c0504d"}


def estilo():
    sns.set_theme(style="whitegrid", context="notebook", font_scale=0.95)
    plt.rcParams.update(
        {
            "figure.dpi": 110,
            "axes.titleweight": "bold",
            "axes.titlesize": 12,
            "axes.spines.top": False,
            "axes.spines.right": False,
            "figure.figsize": (10, 4.2),
        }
    )


def reais(ax, eixo="y"):
    f = mtick.FuncFormatter(lambda v, _: f"R$ {v:,.0f}".replace(",", "."))
    (ax.yaxis if eixo == "y" else ax.xaxis).set_major_formatter(f)


def pct(ax, eixo="y", casas=0):
    (ax.yaxis if eixo == "y" else ax.xaxis).set_major_formatter(mtick.PercentFormatter(1, decimals=casas))


def salvar(fig, nome):
    IMG.mkdir(parents=True, exist_ok=True)
    fig.savefig(IMG / f"{nome}.png", bbox_inches="tight", dpi=130)
