# -*- coding: utf-8 -*-
"""Biblioteca TMDL sem perda: le um arquivo de tabela em blocos de objeto e
serializa de volta byte a byte (round-trip). Usada pelos scripts da camada
agentica (inventario, edicao em lote, glossario, validadores).

Reescrita local (as ferramentas da casa nao estavam nesta maquina).
"""
from __future__ import annotations

import os
import re
from dataclasses import dataclass, field

OBJ_KINDS = ("measure", "column", "partition", "hierarchy", "calculationGroup",
             "calculationItem", "annotation", "changedProperty", "extendedProperty")

NAME_RE = r"(?:'(?:[^']|'')*'|[^\s=']+)"


def unq(name: str) -> str:
    name = name.strip()
    if name.startswith("'") and name.endswith("'"):
        return name[1:-1].replace("''", "'")
    return name


def q(name: str) -> str:
    """Cita um nome TMDL quando necessario."""
    if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
        return name
    return "'" + name.replace("'", "''") + "'"


def indent_of(line: str) -> int:
    n = 0
    for ch in line:
        if ch == "\t":
            n += 1
        else:
            break
    return n


def read_text(path: str) -> str:
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return f.read()


def write_text(path: str, text: str) -> None:
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


@dataclass
class Obj:
    kind: str                 # measure | column | partition | hierarchy | annotation | prop | ...
    name: str                 # nome sem aspas ('' para prop)
    lines: list = field(default_factory=list)   # linhas cruas (com \n), incluindo /// iniciais

    # ---- leitura -------------------------------------------------------
    @property
    def desc_lines(self):
        out = []
        for ln in self.lines:
            if ln.lstrip("\t").startswith("///"):
                out.append(ln)
            else:
                break
        return out

    @property
    def description(self) -> str:
        parts = [ln.strip().lstrip("/").strip() if ln.strip() != "///" else "" for ln in self.desc_lines]
        return "\n".join(parts).strip()

    @property
    def body(self):
        return self.lines[len(self.desc_lines):]

    @property
    def header(self) -> str:
        return self.body[0] if self.body else ""

    def _split(self):
        """Separa expressao e propriedades (nivel base+1)."""
        body = self.body
        if not body:
            return [], []
        base = indent_of(body[0])
        hdr = body[0].rstrip("\r\n")
        expr = []
        m = re.match(r"^\t*\w+\s+" + NAME_RE + r"\s*=\s?(.*)$", hdr)
        rest = m.group(1) if m else None
        i = 1
        if rest is not None:
            if rest.strip() == "```":
                while i < len(body):
                    ln = body[i]
                    i += 1
                    if ln.strip() == "```":
                        break
                    expr.append(ln)
            else:
                if rest.strip():
                    expr.append(rest + "\n")
                while i < len(body):
                    ln = body[i]
                    if ln.strip() == "" or indent_of(ln) > base + 1:
                        expr.append(ln)
                        i += 1
                    else:
                        break
        props = []  # lista de (chave, [linhas])
        cur = None
        while i < len(body):
            ln = body[i]
            i += 1
            if ln.strip() == "":
                if cur is not None:
                    cur[1].append(ln)
                else:
                    props.append(("", [ln]))
                continue
            ind = indent_of(ln)
            if ind == base + 1:
                s = ln.strip()
                key = re.split(r"[\s:=]", s, 1)[0]
                cur = (key, [ln])
                props.append(cur)
            elif cur is not None:
                cur[1].append(ln)
            else:
                props.append(("", [ln]))
        return expr, props

    @property
    def expression(self) -> str:
        expr, _ = self._split()
        txt = "".join(expr)
        lines = txt.split("\n")
        # remove indentacao comum
        nonblank = [l for l in lines if l.strip()]
        if not nonblank:
            return ""
        mn = min(indent_of(l) for l in nonblank)
        return "\n".join(l[mn:] if l.strip() else "" for l in lines).strip()

    def prop(self, key: str):
        _, props = self._split()
        for k, lns in props:
            if k == key:
                first = lns[0].strip()
                if ":" in first and not first.startswith(key + " ="):
                    return first.split(":", 1)[1].strip()
                return first
        return None

    def has_flag(self, key: str) -> bool:
        _, props = self._split()
        for k, lns in props:
            if k == key:
                s = lns[0].strip()
                return s == key or s.replace(" ", "") == key + ":true"
        return False

    @property
    def is_hidden(self) -> bool:
        return self.has_flag("isHidden")

    @property
    def display_folder(self):
        v = self.prop("displayFolder")
        return v

    @property
    def format_string(self):
        return self.prop("formatString")

    @property
    def base_indent(self) -> int:
        return indent_of(self.body[0]) if self.body else 1


@dataclass
class TableFile:
    path: str
    head: list            # linhas antes do primeiro objeto (/// + 'table X' + props de tabela)
    objs: list            # Obj, na ordem
    name: str = ""

    @property
    def table_desc(self) -> str:
        out = []
        for ln in self.head:
            if ln.startswith("///"):
                out.append(ln.strip()[3:].strip())
            else:
                break
        return "\n".join(out).strip()

    def head_props(self):
        return [ln.strip() for ln in self.head if ln.startswith("\t") and indent_of(ln) == 1]

    @property
    def is_hidden(self) -> bool:
        return any(p == "isHidden" or p.replace(" ", "") == "isHidden:true" for p in self.head_props())

    def measures(self):
        return [o for o in self.objs if o.kind == "measure"]

    def columns(self):
        return [o for o in self.objs if o.kind == "column"]

    def partitions(self):
        return [o for o in self.objs if o.kind == "partition"]

    def text(self) -> str:
        return "".join(self.head) + "".join("".join(o.lines) for o in self.objs)

    def save(self):
        write_text(self.path, self.text())


def parse_table(path: str) -> TableFile:
    text = read_text(path)
    lines = text.splitlines(keepends=True)
    # cabeca: ate a primeira linha de nivel 1 que inicia objeto (ou /// de nivel 1)
    i = 0
    head = []
    tname = ""
    while i < len(lines):
        ln = lines[i]
        if indent_of(ln) == 0 and ln.startswith("table "):
            tname = unq(ln[len("table "):].strip())
        if indent_of(ln) == 1 and ln.strip():
            s = ln.strip()
            kw = s.split(" ", 1)[0]
            if kw in OBJ_KINDS or s.startswith("///"):
                break
        head.append(ln)
        i += 1
    objs = []
    cur = None
    pending_desc = []
    while i < len(lines):
        ln = lines[i]
        i += 1
        ind = indent_of(ln)
        s = ln.strip()
        if ind == 1 and s.startswith("///"):
            pending_desc.append(ln)
            continue
        if ind == 1 and s and s.split(" ", 1)[0] in OBJ_KINDS:
            kw = s.split(" ", 1)[0]
            m = re.match(r"^\w+\s+(" + NAME_RE + r")", s)
            nm = unq(m.group(1)) if m else ""
            cur = Obj(kind=kw, name=nm, lines=pending_desc + [ln])
            pending_desc = []
            objs.append(cur)
            continue
        if ind == 0 and s and not s.startswith("///"):
            # nao deveria ocorrer em arquivo de tabela; guarda como prop solta
            cur = Obj(kind="raw0", name="", lines=pending_desc + [ln])
            pending_desc = []
            objs.append(cur)
            continue
        if cur is None:
            head.append(ln)
        else:
            if pending_desc:
                cur.lines.extend(pending_desc)
                pending_desc = []
            cur.lines.append(ln)
    if pending_desc:
        objs.append(Obj(kind="raw", name="", lines=pending_desc))
    tf = TableFile(path=path, head=head, objs=objs, name=tname)
    assert tf.text() == text, f"round-trip falhou: {path}"
    return tf


# ---------------------------------------------------------------- edicao
def _nl(obj: Obj) -> str:
    return "\r\n" if obj.lines and obj.lines[0].endswith("\r\n") else "\n"


def set_description(obj: Obj, text: str, width: int = 0):
    """Substitui /// do objeto. text pode ter varias linhas."""
    nl = _nl(obj)
    tabs = "\t" * obj.base_indent
    new = []
    for para in text.strip().split("\n"):
        para = para.rstrip()
        new.append(f"{tabs}/// {para}{nl}" if para else f"{tabs}///{nl}")
    obj.lines = new + obj.body


def _insert_prop(obj: Obj, line_text: str, after_keys=("formatString", "displayFolder", "lineageTag")):
    """Insere uma linha de propriedade no nivel base+1, logo antes do lineageTag
    (ou no fim do bloco de propriedades, antes das annotations)."""
    nl = _nl(obj)
    tabs = "\t" * (obj.base_indent + 1)
    desc = obj.desc_lines
    body = obj.body
    base = obj.base_indent
    # localizar fim da expressao
    expr, props = obj._split()
    # reconstruir: header + expr ocupam as primeiras len(body) - sum(props) linhas
    nprops = sum(len(l) for _, l in props)
    head_part = body[:len(body) - nprops]
    # indice para inserir: antes da primeira prop com chave lineageTag/annotation/changedProperty
    idx = None
    for j, (k, l) in enumerate(props):
        if k in ("lineageTag", "annotation", "changedProperty", "extendedProperty"):
            idx = j
            break
    newprop = ("_new", [f"{tabs}{line_text}{nl}"])
    if idx is None:
        # ultima prop nao-branca
        k = len(props)
        while k > 0 and props[k - 1][0] == "":
            k -= 1
        props.insert(k, newprop)
    else:
        props.insert(idx, newprop)
    obj.lines = desc + head_part + [ln for _, l in props for ln in l]


def remove_prop(obj: Obj, key: str):
    desc = obj.desc_lines
    body = obj.body
    expr, props = obj._split()
    nprops = sum(len(l) for _, l in props)
    head_part = body[:len(body) - nprops]
    props = [(k, l) for k, l in props if k != key]
    obj.lines = desc + head_part + [ln for _, l in props for ln in l]


def set_prop(obj: Obj, key: str, value):
    """value None remove; True para flag (isHidden); str para 'key: value'."""
    remove_prop(obj, key)
    if value is None or value is False:
        return
    if value is True:
        _insert_prop(obj, key)
    else:
        _insert_prop(obj, f"{key}: {value}")


def set_hidden(obj: Obj, hidden: bool = True):
    set_prop(obj, "isHidden", True if hidden else None)


def set_folder(obj: Obj, folder):
    set_prop(obj, "displayFolder", folder)


def set_table_hidden(tf: TableFile, hidden: bool = True):
    nl = "\r\n" if tf.head and tf.head[0].endswith("\r\n") else "\n"
    tf.head = [ln for ln in tf.head if not (indent_of(ln) == 1 and ln.strip() in ("isHidden", "isHidden: true"))]
    if hidden:
        # inserir apos a linha 'table X'
        for k, ln in enumerate(tf.head):
            if ln.startswith("table "):
                tf.head.insert(k + 1, f"\tisHidden{nl}")
                break


def set_table_description(tf: TableFile, text: str):
    nl = "\r\n" if tf.head and tf.head[0].endswith("\r\n") else "\n"
    k = 0
    while k < len(tf.head) and tf.head[k].startswith("///"):
        k += 1
    rest = tf.head[k:]
    new = []
    for para in text.strip().split("\n"):
        para = para.rstrip()
        new.append(f"/// {para}{nl}" if para else f"///{nl}")
    tf.head = new + rest


# ---------------------------------------------------------------- modelo
def model_dir(root: str) -> str:
    for d in os.listdir(root):
        if d.endswith(".SemanticModel"):
            return os.path.join(root, d, "definition")
    raise FileNotFoundError("SemanticModel nao encontrado em " + root)


def load_model(defdir: str):
    tdir = os.path.join(defdir, "tables")
    tables = {}
    for fn in sorted(os.listdir(tdir)):
        if fn.endswith(".tmdl"):
            tf = parse_table(os.path.join(tdir, fn))
            tables[tf.name] = tf
    return tables


REF_MEASURE = re.compile(r"(?<![\w'\]])\[([^\]]+)\]")
REF_COLUMN = re.compile(r"('(?:[^']|'')+'|[A-Za-z_][\w\.]*)\s*\[([^\]]+)\]")


def strip_comments(dax: str) -> str:
    out = []
    for ln in dax.split("\n"):
        # remove // e -- fora de strings (aproximado)
        res, in_str = [], False
        k = 0
        while k < len(ln):
            ch = ln[k]
            if ch == '"':
                in_str = not in_str
            if not in_str and (ln[k:k + 2] == "//" or ln[k:k + 2] == "--"):
                break
            res.append(ch)
            k += 1
        out.append("".join(res))
    txt = "\n".join(out)
    return re.sub(r"/\*.*?\*/", "", txt, flags=re.S)


def refs(dax: str):
    """(medidas_referenciadas, colunas_referenciadas[(tabela,coluna)])"""
    d = strip_comments(dax)
    d = re.sub(r'"(?:[^"]|"")*"', '""', d)
    cols = set()
    for m in REF_COLUMN.finditer(d):
        cols.add((unq(m.group(1)), m.group(2)))
    # medidas: [X] nao precedido por nome de tabela
    meas = set()
    for m in re.finditer(r"(\S?)\[([^\]]+)\]", d):
        prev = d[:m.start(2) - 1]
        if re.search(r"('(?:[^']|'')+'|[A-Za-z_][\w\.]*)\s*$", prev):
            continue
        meas.add(m.group(2))
    return meas, cols
