"""Aponta o parametro PastaSaida do modelo Power BI para a pasta saida/powerbi deste clone.

O PBIP le os parquet por um caminho absoluto (exigencia do conector de arquivo do Power BI). O repositorio
traz um caminho neutro; rode este script uma vez depois de clonar, antes de abrir o .pbip:

    py tools/apontar_pasta.py            aponta para <este clone>/saida/powerbi/
    py tools/apontar_pasta.py --neutro   volta ao caminho neutro (antes de um commit)

Alternativa sem Python: no Power BI Desktop, Transformar dados > Editar parametros > PastaSaida.
"""

import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
NEUTRO = "C:\\clientes-rfv-cohort-risco\\saida\\powerbi\\"
EXPR = RAIZ / "powerbi" / "Clientes RFV Cohort Risco.SemanticModel" / "definition" / "expressions.tmdl"


def main() -> None:
    pasta = NEUTRO if "--neutro" in sys.argv else str(RAIZ / "saida" / "powerbi") + "\\"
    texto = EXPR.read_bytes().decode("utf-8")  # bytes: preserva o fim de linha do arquivo
    novo, n = re.subn(r'(expression PastaSaida = )"[^"]*"', lambda m: f'{m.group(1)}"{pasta}"', texto)
    if n != 1:
        sys.exit("PastaSaida nao encontrado em expressions.tmdl")
    EXPR.write_bytes(novo.encode("utf-8"))
    print(f"PastaSaida = {pasta}")


if __name__ == "__main__":
    main()
