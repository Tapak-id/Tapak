from html import escape

CSS = """
@page { size: A4; margin: 18mm }
body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; color: #111827 }
h1 { font-size: 18pt; margin: 0 0 4px } h2 { font-size: 13pt; margin: 18px 0 6px }
table { border-collapse: collapse; width: 100% } th, td { border: 1px solid #d1d5db; padding: 5px 7px; text-align: left; font-size: 10pt }
th { background: #eff6ff } .muted { color: #6b7280; font-size: 9pt }
"""


def rp(n):
    return "Rp " + f"{int(n):,}".replace(",", ".")


def render_berkas(d: dict, for_funder: bool) -> bytes:
    from weasyprint import HTML

    e = escape
    rows = "".join(
        f"<tr><td>{s['order']}</td><td>{e(s['name'])}</td><td>{e(s['group'])}</td>"
        f"<td>{rp(s['cost_low'])} – {rp(s['cost_high'])}</td><td>{e(s['status'])}</td></tr>"
        for s in d["plan"]["stages"]
    )
    crit = "".join(f"<tr><td>{e(k['kode'])}</td><td>{e(k.get('nama', ''))}</td><td>{e(k['hasil'])}</td></tr>" for k in d["assessment"]["kriteria"]) if d["assessment"] else ""
    ident = f"Kode berkas {e(d['code'])} · {e(d.get('rt_rw') or '-')}" if for_funder else f"{e(d['label'])} · {e(d['address'])}"
    note = (
        "Rentang biaya dihitung dari tabel harga contoh (versi "
        f"{e(d['plan']['versi_harga'])}), bukan penawaran. Temuan AI hanya indikasi awal dan perlu dicek tukang."
    )
    html = f"""<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1>Berkas perbaikan rumah</h1><div class="muted">{ident}</div>
<h2>Rencana bertahap</h2>
<table><tr><th>#</th><th>Tahap</th><th>Kelompok</th><th>Rentang biaya</th><th>Status</th></tr>{rows}</table>
<p><b>Total:</b> {rp(d['plan']['total_low'])} – {rp(d['plan']['total_high'])}</p>
{"<h2>Kriteria</h2><table><tr><th>Kode</th><th>Kriteria</th><th>Hasil</th></tr>" + crit + "</table>" if crit else ""}
<p class="muted">{note}</p></body></html>"""
    return HTML(string=html).write_pdf()
