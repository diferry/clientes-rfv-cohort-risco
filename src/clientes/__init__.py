"""Clientes: RFV, cohort e risco de abandono sobre uma base de food service mascarada."""

import warnings


# pandas 2.3 com numpy 2.5 avisa em todo pd.Timedelta(days=n); o aviso e da biblioteca, nao do uso
def silenciar():
    warnings.filterwarnings("ignore", message="The 'generic' unit for NumPy timedelta", category=DeprecationWarning)


silenciar()
