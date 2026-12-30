"""Draw the homepage diagrams: python3 docs/diagrams/build.py

Writes a wide and a phone version of each to assets/diagrams/. Icons: Lucide (ISC) and Simple Icons (CC0).
"""
import re
from math import cos, pi, sin
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parents[1] / "assets" / "diagrams"
INK, MUTED, LINE, TEAL, AMBER, VIOLET = "#eff5f9", "#a4b7c8", "#5d7f93", "#60e0d9", "#ffc46b", "#b9a2ff"
STYLE = """
text{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;fill:#eff5f9}
.zone{font:600 12px ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.08em}
.flow{stroke-dasharray:3 9;animation:flow 1.6s linear infinite}
.pulse{animation:pulse 4s ease-in-out infinite}
@keyframes flow{to{stroke-dashoffset:-24}}
@keyframes pulse{50%{opacity:.35}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.dot{display:none}}
"""


class Drawing:
    def __init__(self, width, height, title):
        self.size, self.title = (width, height), title
        self.back, self.wires, self.front = [], [], []

    def icon(self, name, x, y, size, color):
        source = (HERE / "icons" / f"{name}.svg").read_text()
        body = re.search(r"<svg[^>]*>(.*)</svg>", source, re.S).group(1)
        body = re.sub(r"<title>.*?</title>|\n\s*", " ", body).strip()
        paint = (f'fill="none" stroke="{color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
                 if name.startswith("lu-") else f'fill="{color}"')
        self.front.append(f'<svg x="{x - size / 2:.1f}" y="{y - size / 2:.1f}" width="{size}" height="{size}" viewBox="0 0 24 24" {paint}>{body}</svg>')

    def text(self, x, y, value, size=14, color=INK, anchor="middle", weight=600):
        self.front.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" style="fill:{color}">{value}</text>')

    def node(self, x, y, icon, label="", r=26, color=TEAL, shape="square", side="below", size=14):
        if shape == "circle":
            outline = f'<circle cx="{x}" cy="{y}" r="{r}"'
        elif shape == "hex":
            points = " ".join(f"{x + r * 1.12 * cos(pi / 3 * i + pi / 6):.1f},{y + r * 1.12 * sin(pi / 3 * i + pi / 6):.1f}" for i in range(6))
            outline = f'<polygon points="{points}" stroke-linejoin="round"'
        else:
            outline = f'<rect x="{x - r}" y="{y - r}" width="{2 * r}" height="{2 * r}" rx="{r * .34:.1f}"'
        self.front.append(f'{outline} fill="none" stroke="{color}" stroke-width="7" opacity=".1"/>')
        self.front.append(f'{outline} fill="#0d1a27" stroke="{color}" stroke-width="1.3"/>')
        if icon:
            self.icon(icon, x, y, r * 1.05, color)
        if label:
            if side == "below":
                self.text(x, y + r + 19, label, size)
            elif side == "above":
                self.text(x, y - r - 11, label, size)
            else:
                self.text(x + (r + 12 if side == "right" else -r - 12), y + 5, label, size, anchor="start" if side == "right" else "end")

    def zone(self, x, y, w, h, label="", color=LINE, icon=None, dashed=False, fill=.035):
        dash = ' stroke-dasharray="5 6"' if dashed else ""
        self.back.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{color}" fill-opacity="{fill}" stroke="{color}" stroke-opacity=".55"{dash}/>')
        left = x + 20
        if icon:
            self.icon(icon, left + 8, y + 24, 17, color)
            left += 26
        if label:
            self.front.append(f'<text class="zone" x="{left}" y="{y + 28}" style="fill:{color}">{label.upper()}</text>')

    def wire(self, a, b, color=LINE, bend="h", dashed=False, dot=0, width=1.3):
        (x1, y1), (x2, y2) = a, b
        if bend == "h":
            path = f"M{x1} {y1}C{(x1 + x2) / 2} {y1} {(x1 + x2) / 2} {y2} {x2} {y2}"
        elif bend == "v":
            path = f"M{x1} {y1}C{x1} {(y1 + y2) / 2} {x2} {(y1 + y2) / 2} {x2} {y2}"
        else:
            path = f"M{x1} {y1}L{x2} {y2}"
        flow = ' class="flow"' if dashed else ""
        self.wires.append(f'<path d="{path}" fill="none" stroke="{color}" stroke-width="{width}" stroke-opacity=".8" stroke-linecap="round"{flow}/>')
        if dot:
            start = (x1 * 7 + y1 * 13 + y2 * 5) % 40 / 10
            self.wires.append(f'<circle class="dot" r="2.6" fill="{color if color != LINE else TEAL}"><animateMotion dur="{dot}s" begin="-{start}s" repeatCount="indefinite" path="{path}"/></circle>')

    def save(self, name):
        width, height = self.size
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label="{self.title}">'
            f'<style>{STYLE}</style>' + "".join(self.back + self.wires + self.front) + "</svg>\n")


def pill(d, x, y, label, color=TEAL):
    d.front.append(f'<rect x="{x - 26}" y="{y - 14}" width="52" height="28" rx="14" fill="#0c131e" stroke="{color}" stroke-width="1.2"/>')
    d.text(x, y + 5, label, 13, color)


DEVICES = ["lu-laptop", "lu-monitor", "lu-cloud"]
CONTEXT = [("lu-library", "KB"), ("lu-wrench", "Skills"), ("lu-plug", "MCP"), ("lu-search", "RAG"), ("lu-file-text", "Docs")]


def device_block(d, x, y, w, h, gap, spacing):
    """A block whose top border opens for the laptop, desktop and cloud icons: each runs all that is inside."""
    r, x2, y2, start, end = 18, x + w, y + h, x + gap, x + gap + spacing * 3
    d.back.append(f'<path d="M{end} {y}H{x2 - r}Q{x2} {y} {x2} {y + r}V{y2 - r}Q{x2} {y2} {x2 - r} {y2}H{x + r}Q{x} {y2} {x} {y2 - r}V{y + r}Q{x} {y} {x + r} {y}H{start}" '
                  f'fill="{TEAL}" fill-opacity=".03" stroke="{TEAL}" stroke-opacity=".6" stroke-width="1.4"/>')
    for i, icon in enumerate(DEVICES):
        d.icon(icon, start + spacing * (i + .5), y, 24, TEAL)


def strip(d, x, y, w, h, icon, label, color=TEAL):
    """A bar with one icon and one label, centered."""
    d.zone(x, y, w, h, "", MUTED, fill=.06)
    left = x + (w - len(label) * 7.6 - 32) / 2
    d.icon(icon, left + 11, y + h / 2, 22, color)
    d.text(left + 32, y + h / 2 + 5, label, 14, anchor="start")


def agentic_wide():
    d = Drawing(1160, 704, "Joe's agentic development setup")
    d.zone(200, 16, 710, 128, "Context engineering", VIOLET, dashed=True, fill=.06)
    for i, (icon, label) in enumerate(CONTEXT):
        d.node(295 + i * 130, 82, icon, label, 21, VIOLET)
    d.wire((555, 144), (555, 196), VIOLET, "l", True)
    device_block(d, 200, 196, 710, 384, 26, 44)
    hub, rows = (330, 388), (268, 382, 496)
    for y in rows:
        d.wire((hub[0] + 44, hub[1]), (544, y), TEAL, dot=3.2)
        for i in (-1, 0, 1):
            d.wire((602, y), (781, y + i * 35), AMBER, dot=2.6 if i else 0)
            d.node(797, y + i * 35, "lu-bot", "", 14, AMBER, "circle")
        d.node(573, y, "lu-network", "", 27, TEAL, "hex")
    d.node(*hub, "lu-brain", "", 42, TEAL, "hex")
    d.text(330, 459, "General")
    d.text(330, 477, "orchestrator")
    d.text(573, 552, "Project orchestrators")
    d.text(797, 565, "Sub-agents")
    # Outside the block
    d.wire((116, 268), (200, 268), INK, "l", True)
    d.node(88, 268, "lu-smartphone", "Phone", 27, INK)
    d.node(58, 350, "si-claude", "Claude", 17, INK, "circle", size=12)
    d.node(118, 350, "si-openai", "ChatGPT", 17, INK, "circle", size=12)
    d.wire((116, 484), (200, 484), INK, "l", True)
    d.node(88, 484, "lu-calendar-clock", "Schedules", 27, INK)
    d.wire((910, 388), (1036, 388), TEAL, "l", True, width=2)
    pill(d, 973, 388, "A2A")
    d.node(1076, 388, "lu-users", "Collaborators", 38, INK, "circle", size=15)
    for x, icon, label in [(200, "lu-activity", "Mission Control"), (565, "lu-square-kanban", "Project boards")]:
        d.wire((x + 172, 580), (x + 172, 628), LINE, "l", True)
        strip(d, x, 628, 345, 58, icon, label)
    d.save("agentic-setup")


def agentic_phone():
    d = Drawing(380, 820, "Joe's agentic development setup")
    for x, icon, label, color, shape in [(66, "lu-smartphone", "Phone", INK, "square"), (190, "lu-calendar-clock", "Schedules", INK, "square"), (314, "lu-users", "Collaborators", INK, "circle")]:
        d.node(x, 32, icon, label, 22, color, shape, size=13)
    d.node(46, 108, "si-claude", "", 15, INK, "circle")
    d.node(86, 108, "si-openai", "", 15, INK, "circle")
    d.wire((66, 126), (66, 168), INK, "l", True)
    d.wire((190, 82), (240, 168), INK, "v", True)
    d.wire((314, 82), (314, 168), TEAL, "l", True, width=2)
    pill(d, 314, 122, "A2A")
    device_block(d, 8, 168, 364, 376, 92, 36)
    for x in (72, 190, 308):
        d.wire((190, 290), (x, 366), TEAL, "v", dot=3.2)
        for i in (-1, 0, 1):
            d.wire((x, 416), (x + i * 34, 484), AMBER, "v", dot=2.6 if i else 0)
            d.node(x + i * 34, 497, "lu-bot", "", 13, AMBER, "circle")
        d.node(x, 390, "lu-network", "", 24, TEAL, "hex")
    d.node(190, 250, "lu-brain", "", 36, TEAL, "hex")
    d.text(142, 246, "General", 13, anchor="end")
    d.text(142, 263, "orchestrator", 13, anchor="end")
    d.front.append('<rect x="106" y="424" width="168" height="24" rx="12" fill="#0c161f"/>')
    d.text(190, 441, "Project orchestrators", 13)
    d.text(190, 531, "Sub-agents", 13)
    for x, icon, label in [(8, "lu-activity", "Mission Control"), (196, "lu-square-kanban", "Project boards")]:
        d.wire((x + 88, 544), (x + 88, 576), LINE, "l", True)
        strip(d, x, 576, 176, 52, icon, label)
    d.wire((190, 544), (190, 668), VIOLET, "l", True)
    d.zone(8, 668, 364, 138, "Context engineering", VIOLET, dashed=True, fill=.06)
    for i, (icon, label) in enumerate(CONTEXT):
        d.node(50 + i * 70, 742, icon, label, 20, VIOLET, size=13)
    d.save("agentic-setup-phone")


APPS = [("VizPilot", "lu-chart-pie", "si-postgresql", "Postgres"), ("CarePath", "lu-heart-pulse", "si-postgresql", "Postgres"),
        ("SpeechCraft", "lu-gamepad-2", "lu-database", "Worlds")]


def apps_wide():
    d = Drawing(1160, 730, "Joe's agent-powered apps and their shared pattern")
    d.zone(20, 20, 1120, 440, "Cloud", icon="lu-cloud")
    for i, (name, icon, store, store_label) in enumerate(APPS):
        x = 210 + i * 370
        d.zone(x - 160, 66, 320, 200, "", TEAL)
        d.icon(icon, x - 128, 98, 24, TEAL)
        d.text(x - 108, 104, name, 18, anchor="start", weight=700)
        for dx, ic, label in [(-100, "lu-monitor", "Frontend"), (0, "lu-server", "Backend"), (100, store, store_label)]:
            d.node(x + dx, 178, ic, label, 27, INK if dx else TEAL, size=13)
        d.wire((x - 73, 178), (x - 27, 178), TEAL, "l", dot=1.8)
        d.wire((x + 27, 178), (x + 73, 178), TEAL, "l", dot=1.8)
        d.wire((x, 234), (x, 318), AMBER, "l", dot=2)
        d.wire((x + 40, 358), (x + 92, 358), AMBER, "l", True)
        d.node(x, 358, "lu-bot", "", 36, AMBER, "hex")
        d.node(x + 118, 358, "lu-gauge", "Control center", 26, AMBER, size=13)
        d.text(x, 422, "MultiPaaS node", 14)
        d.wire((x, 436), (395, 510), VIOLET, "v", dot=3.6)
    # The apps call Jev themselves; in SpeechCraft it is optional.
    d.wire((740, 230), (756, 511), VIOLET, "h", dot=3.6)
    d.wire((790, 230), (774, 511), VIOLET, "h", True)
    d.node(395, 544, "lu-sparkles", "", 34, VIOLET, "circle")
    d.text(395, 604, "LLM")
    d.text(395, 623, "Hugging Face", 13, MUTED, weight=400)
    d.node(765, 544, "lu-split", "", 34, VIOLET, "circle")
    d.text(765, 604, "Jev")
    d.text(765, 623, "decision model", 13, MUTED, weight=400)
    d.zone(20, 654, 1120, 60, "", MUTED, fill=.06)
    for x, icon, label, note in [(330, "si-githubactions", "GitHub Actions", "Cloud Run"), (690, "si-terraform", "Terraform", "AWS")]:
        d.icon(icon, x, 684, 24, TEAL)
        d.text(x + 24, 689, label, 15, anchor="start")
        d.text(x + 36 + len(label) * 7.8, 689, note, 14, MUTED, "start", 400)
    d.save("agent-apps")


def apps_phone():
    d = Drawing(380, 952, "Joe's agent-powered apps and their shared pattern")
    d.zone(8, 8, 364, 726, "Cloud", icon="lu-cloud")
    for i, (name, icon, store, store_label) in enumerate(APPS):
        y = 48 + i * 226
        d.zone(24, y, 332, 212, "", TEAL)
        d.icon(icon, 52, y + 27, 21, TEAL)
        d.text(70, y + 33, name, 16, anchor="start", weight=700)
        for x, ic, label in [(80, "lu-monitor", "Frontend"), (190, "lu-server", "Backend"), (300, store, store_label)]:
            d.node(x, y + 76, ic, label, 22, INK if x != 190 else TEAL, size=12)
        d.wire((102, y + 76), (168, y + 76), TEAL, "l", dot=1.8)
        d.wire((212, y + 76), (278, y + 76), TEAL, "l", dot=1.8)
        d.wire((190, y + 122), (190, y + 136), AMBER, "l")
        d.wire((218, y + 164), (280, y + 164), AMBER, "l", True)
        d.node(190, y + 164, "lu-bot", "", 25, AMBER, "hex")
        d.text(152, y + 161, "MultiPaaS", 12, anchor="end")
        d.text(152, y + 176, "node", 12, anchor="end")
        d.node(300, y + 158, "lu-gauge", "Control center", 20, AMBER, size=11)
    for x, icon, label, note in [(110, "lu-split", "Jev", "decision model"), (270, "lu-sparkles", "LLM", "Hugging Face")]:
        d.wire((190, 734), (x, 762), VIOLET, "v", dot=2)
        d.node(x, 788, icon, "", 26, VIOLET, "circle")
        d.text(x, 835, label, 14)
        d.text(x, 853, note, 12, MUTED, weight=400)
    d.zone(8, 878, 364, 60, "", MUTED, fill=.06)
    for x, icon, label, note in [(44, "si-githubactions", "GitHub Actions", "Cloud Run"), (236, "si-terraform", "Terraform", "AWS")]:
        d.icon(icon, x, 908, 22, TEAL)
        d.text(x + 20, 904, label, 13, anchor="start")
        d.text(x + 20, 921, note, 12, MUTED, "start", 400)
    d.save("agent-apps-phone")


def carepath_wide():
    d = Drawing(1160, 760, "CarePath's scalable AWS setup")
    d.zone(238, 16, 754, 634, "AWS private network", icon="lu-cloud")
    d.zone(376, 60, 500, 572, "Kubernetes (EKS)", TEAL, icon="si-kubernetes")
    for y, h, label, color in [(104, 152, "App", INK), (270, 166, "Agents", AMBER), (450, 166, "Data hub", VIOLET)]:
        d.zone(392, y, 468, h, label, color, fill=.03)
    app, agents, hub = 178, 354, 534
    # Way in
    d.wire((82, app), (134, app), TEAL, "l", True)
    d.wire((158, app - 26), (158, 96), LINE, "l", True)
    d.wire((184, app), (280, app), TEAL, "l", True)
    d.wire((332, app), (444, app), TEAL, "l", dot=2)
    d.node(56, app, "lu-globe", "Browser", 26, INK, "circle")
    d.node(158, app, "lu-network", "CloudFront", 26)
    d.node(158, 70, "si-amazons3", "Web page", 24, side="above", size=13)
    d.node(306, app, "lu-split", "Load", 26)
    d.text(306, app + 62, "balancer")
    # App
    d.wire((496, app), (594, app), TEAL, "l", dot=2)
    d.wire((646, app), (754, app), TEAL, "l", dot=2)
    d.node(470, app, "lu-message-square", "Chat API", color=INK)
    d.node(620, app, "lu-server", "Data API", color=INK)
    d.node(780, app, "si-mongodb", "MongoDB", color=INK)
    # Agents
    d.wire((600, app + 50), (482, agents - 26), AMBER, "v", dot=3)
    d.wire((496, agents), (590, agents), AMBER, "l", dot=2)
    d.wire((650, agents), (754, agents), AMBER, "l", dot=2)
    d.wire((780, agents - 26), (640, app + 50), AMBER, "v", True)
    d.wire((806, agents), (1046, agents), AMBER, "l", dot=3)
    d.wire((620, agents + 54), (908, 416), AMBER, "h", True)
    d.node(470, agents, "lu-bot", "Agent API", color=AMBER)
    d.node(620, agents, "si-temporal", "Temporal", 29, AMBER, "hex")
    d.node(780, agents, "lu-cpu", "Worker", color=AMBER)
    d.node(1080, agents, "lu-sparkles", "Bedrock", 34, AMBER, "circle")
    d.text(1080, agents + 72, "LLM", 13, MUTED, weight=400)
    # Data hub
    d.wires.append(f'<path d="M594 {app + 12}Q548 {app + 14} 548 {app + 60}V{hub - 70}Q548 {hub - 40} 488 {hub - 26}" fill="none" stroke="{VIOLET}" stroke-width="1.3" stroke-opacity=".8" class="flow"/>')
    for a, b in [(470, 578), (578, 686), (686, 794)]:
        d.wire((a + 26, hub), (b - 26, hub), VIOLET, "l", dot=1.8)
    d.wire((820, hub), (908, hub), VIOLET, "l", dot=1.8)
    d.node(470, hub, "lu-server", "Hub API", color=VIOLET)
    d.node(578, hub, "si-apachekafka", "Kafka", color=VIOLET)
    d.node(686, hub, "si-apacheairflow", "Airflow", color=VIOLET)
    d.node(794, hub, "si-dbt", "dbt", color=VIOLET)
    d.node(934, 416, "si-postgresql", "Postgres", color=INK, size=13)
    d.node(934, hub, "si-postgresql", "Postgres", color=INK, size=13)
    # Foundation
    d.zone(238, 672, 754, 64, "", MUTED, fill=.06)
    for x, icon, label in [(272, "si-terraform", "Terraform"), (452, "lu-container", "Image registry"), (664, "lu-key-round", "Secrets"), (832, "lu-activity", "Audit log")]:
        d.icon(icon, x, 704, 22, TEAL)
        d.text(x + 20, 709, label, 14, anchor="start")
    d.save("carepath-aws")


def carepath_phone():
    d = Drawing(380, 1180, "CarePath's scalable AWS setup")
    d.wire((90, 70), (180, 70), TEAL, "l", True)
    d.wire((222, 70), (298, 70), LINE, "l", True)
    d.wire((200, 116), (190, 178), TEAL, "v", True)
    d.node(66, 70, "lu-globe", "Browser", 24, INK, "circle", size=13)
    d.node(200, 70, "lu-network", "CloudFront", 24, size=13)
    d.node(320, 70, "si-amazons3", "Web page", 22, size=13)
    d.zone(8, 138, 364, 842, "AWS private", icon="lu-cloud")
    d.node(190, 200, "lu-split", "Load balancer", 22, size=13)
    d.zone(20, 262, 340, 580, "Kubernetes (EKS)", TEAL, icon="si-kubernetes")
    xs = (82, 190, 298)
    d.wire((190, 246), (190, 360), TEAL, "l", dot=2.4)
    for y, h, label, color, items in [
        (304, 150, "App", INK, [("lu-message-square", "Chat API"), ("lu-server", "Data API"), ("si-mongodb", "MongoDB")]),
        (464, 150, "Agents", AMBER, [("lu-bot", "Agent API"), ("si-temporal", "Temporal"), ("lu-cpu", "Worker")]),
    ]:
        d.zone(30, y, 320, h, label, color, fill=.03)
        for i, (icon, name) in enumerate(items):
            if i:
                d.wire((xs[i - 1] + 24, y + 80), (xs[i] - 24, y + 80), TEAL if color == INK else color, "l", dot=1.8)
            d.node(xs[i], y + 80, icon, name, 23, color, size=13)
    d.wire((190, 430), (82, 520), AMBER, "v", dot=2.4)
    d.zone(30, 624, 320, 206, "Data hub", VIOLET, fill=.03)
    hub = [(82, 698, "lu-server", "Hub API"), (190, 698, "si-apachekafka", "Kafka"), (298, 698, "si-apacheairflow", "Airflow"), (298, 782, "si-dbt", "")]
    d.wire((106, 698), (166, 698), VIOLET, "l", dot=1.8)
    d.wire((214, 698), (274, 698), VIOLET, "l", dot=1.8)
    d.wire((298, 744), (298, 760), VIOLET, "l")
    for x, y, icon, name in hub:
        d.node(x, y, icon, name, 23 if name else 21, VIOLET, size=13)
    d.text(262, 787, "dbt", 13, anchor="end")
    d.wire((150, 842), (150, 876), AMBER, "l", True)
    d.wire((298, 804), (250, 876), VIOLET, "v", dot=2)
    d.node(150, 900, "si-postgresql", "", 23, INK)
    d.node(240, 900, "si-postgresql", "", 23, INK)
    d.text(195, 946, "Postgres", 13)
    d.wires.append(f'<path d="M322 544Q364 544 364 590V960Q364 990 340 1010" fill="none" stroke="{AMBER}" stroke-width="1.3" stroke-opacity=".8"/>')
    d.node(322, 1032, "lu-sparkles", "Bedrock LLM", 25, AMBER, "circle", side="left", size=14)
    d.zone(8, 1078, 364, 90, "", MUTED, fill=.06)
    for x, y, icon, label in [(40, 1104, "si-terraform", "Terraform"), (200, 1104, "lu-container", "Image registry"), (40, 1142, "lu-key-round", "Secrets"), (200, 1142, "lu-activity", "Audit log")]:
        d.icon(icon, x, y, 20, TEAL)
        d.text(x + 18, y + 5, label, 13, anchor="start")
    d.save("carepath-aws-phone")


if __name__ == "__main__":
    for draw in (agentic_wide, agentic_phone, apps_wide, apps_phone, carepath_wide, carepath_phone):
        draw()
