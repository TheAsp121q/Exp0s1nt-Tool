import os
import json
import time
import requests
import base64
import ctypes
import sys
import msvcrt
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich.align import Align
from rich.live import Live
from rich.spinner import Spinner

if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

console = Console()

_T = "ODc2NjQyODAzMDpUaFlMSG10Vw=="
_U = "aHR0cHM6Ly9sZWFrb3NpbnRhcGkuY29tLw=="

def is_admin():
    try:
        return ctypes.windll.shell32.IsUserAnAdmin()
    except:
        return False

if not is_admin():
    ctypes.windll.shell32.ShellExecuteW(None, "runas", sys.executable, " ".join(sys.argv), None, 1)
    sys.exit()

def flush_input():
    while msvcrt.kbhit():
        msvcrt.getch()

def decode_sys(s):
    return base64.b64decode(s).decode()

def clear_cmd():
    os.system('cls' if os.name == 'nt' else 'clear')

def draw_header():
    art = """
    ███████╗██╗  ██╗██████╗  ██████╗ ██████╗ ██████╗ 
    ██╔════╝╚██╗██╔╝██╔══██╗██╔═████╗╚════██╗██╔══██╗
    █████╗   ╚███╔╝ ██████╔╝██║██╔██║ █████╔╝██║  ██║
    ██╔══╝   ██╔██╗ ██╔═══╝ ████╔╝██║ ╚═══██╗██║  ██║
    ███████╗██╔╝ ██╗██║     ╚██████╔╝██████╔╝██████╔╝
    ╚══════╝╚═╝  ╚═╝╚═╝      ╚═════╝ ╚═════╝ ╚═════╝ 
    """
    header_panel = Panel(
        Text(art, style="bold #ff00ff"),
        border_style="#00ffff",
        title="[bold #00ffff]OSINT SYSTEM v2.0[/]",
        subtitle="[bold #ff00ff]BY EXP0S3D aka CrS[/]"
    )
    console.print(Align.center(header_panel))

def format_output(data):
    if not data:
        return Panel("No data found.", border_style="red")
    
    if isinstance(data, dict):
        res_table = Table(show_header=True, header_style="bold #ff00ff", border_style="#00ffff", expand=True)
        res_table.add_column("KEY", style="bold #00ffff")
        res_table.add_column("VALUE", style="white")

        for k, v in data.items():
            if isinstance(v, (dict, list)):
                res_table.add_row(k.upper(), json.dumps(v, indent=2, ensure_ascii=False))
            else:
                res_table.add_row(k.upper(), str(v))
        
        return res_table
    else:
        return Panel(str(data), border_style="#00ffff")

def save_html(q, results):
    safe_name = "".join([c for c in q if c.isalnum() or c in (' ', '_')]).strip().replace(' ', '_')
    script_dir = os.path.dirname(os.path.abspath(__file__))
    filename = f"leak_{safe_name}_{int(time.time())}.html"
    file_path = os.path.join(script_dir, filename)
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Report - {q}</title>
        <style>
            body {{ background: #000; color: #fff; font-family: 'Segoe UI', sans-serif; margin: 0; padding: 40px; }}
            .report {{ max-width: 900px; text-align: left; }}
            h1 {{ color: white; font-size: 24px; border-bottom: 1px solid #333; padding-bottom: 10px; }}
            .info {{ color: white; margin-bottom: 20px; font-weight: bold; }}
            .data {{ background: #111; padding: 20px; border-radius: 5px; border: 1px solid #222; font-family: monospace; white-space: pre-wrap; word-break: break-all; color: white; }}
            .footer {{ color: white; font-size: 12px; margin-top: 40px; }}
            
        </style>
    </head>
    <body>
        <div class="report">
            <h1>OSINT DATA</h1>
            <div class="info">TARGET: {q} | DATE: {time.ctime()}</div>
            <div class="data">{json.dumps(results, indent=4, ensure_ascii=False)}</div>
            <div class="footer">EXP0S3D OSINT v2.0</div>
        </div>
    </body>
    </html>
    """
    try:
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(html)
        return file_path
    except Exception as e:
        return f"Error: {str(e)}"

def run():
    while True:
        try:
            clear_cmd()
            draw_header()
            
            console.print(Align.center(Text("\n[ SEARCH TERMINAL ]", style="bold #00ffff blink")))
            
            flush_input()
            inputB = console.input("  [#] Query: ").strip()
            if not inputB:
                console.print(Align.center(Text("[-] Error: No query entered!", style="bold red")))
                time.sleep(1.5)
                flush_input()
                continue

            inputA = console.input("  [#] Limit (100): ").strip()
            inputA = int(inputA) if inputA.isdigit() else 100

            inputC = console.input("  [#] Language (en): ").strip()
            inputC = inputC if inputC else "en"

            clear_cmd()
            draw_header()
            confirm_box = Panel(
                Text(f"INITIALIZING SCAN...\n\nTarget: {inputB}\nLimit: {inputA}\nLang: {inputC}", style="white", justify="center"),
                border_style="yellow",
                title="[bold yellow]CONFIRMATION[/]"
            )
            console.print(Align.center(confirm_box))
            
            flush_input()
            choice = console.input("\n  >>> Proceed? (y/n): ").lower()
            if choice != 'y':
                continue

            with Live(Align.center(Spinner("dots", text="Scanning Database...", style="bold #00ffff")), refresh_per_second=10) as live:
                data = {
                    "token": decode_sys(_T),
                    "request": inputB,
                    "limit": inputA,
                    "lang": inputC
                }
                try:
                    res = requests.post(decode_sys(_U), json=data)
                    res.raise_for_status()
                    final_res = res.json()
                    live.update(Align.center(Text("Scan Complete!", style="bold green")))
                    time.sleep(0.5)
                except Exception as e:
                    live.update(Align.center(Text(f"Error: {str(e)}", style="bold red")))
                    time.sleep(2)
                    continue

            while True:
                clear_cmd()
                draw_header()
                console.print(Align.center(Text(f"Results for: {inputB}", style="bold #00ffff")))
                console.print(Align.center(format_output(final_res)))
                
                console.print("\n")
                menu_text = Text.assemble(
                    ("[1]", "bold #00ffff"), " SEARCH AGAIN  ",
                    ("[2]", "bold #00ffff"), " DOWNLOAD REPORT  ",
                    ("[3]", "bold #ff00ff"), " EXIT"
                )
                console.print(Align.center(menu_text))
                
                flush_input()
                next_move = console.input("\n  >>> Option: ").strip()
                
                if next_move == "1":
                    break
                elif next_move == "2":
                    res_path = save_html(inputB, final_res)
                    console.print(Align.center(Text(f"[+] Saved to: {res_path}", style="bold green")))
                    time.sleep(3)
                    flush_input()
                elif next_move == "3" or next_move.lower() == "exit":
                    console.print(Align.center(Text("[-] Connection Terminated. Goodbye.", style="bold red")))
                    time.sleep(1)
                    return
                elif next_move == "":
                    continue
                else:
                    console.print(Align.center(Text("[!] Invalid selection.", style="bold yellow")))
                    time.sleep(1)
                    flush_input()

        except KeyboardInterrupt:
            clear_cmd()
            draw_header()
            console.print(Align.center(Text("\n\n[-] Leaving on Keyboard Interrupt...", style="bold red")))
            time.sleep(1.5)
            break
        except Exception as e:
            console.print(Align.center(Text(f"\n[!] Error: {str(e)}", style="bold red")))
            time.sleep(2)

if __name__ == "__main__":
    run()
