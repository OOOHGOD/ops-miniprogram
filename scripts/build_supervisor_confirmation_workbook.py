from __future__ import annotations

from datetime import datetime
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, NamedStyle, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.properties import CalcProperties


OUTPUT = Path(__file__).resolve().parent.parent / "物业小程序一期_主管确认填写表_V0.5_2026-12-10.xlsx"

PRIMARY = "233B50"
SECONDARY = "336B87"
PALE = "EAF0F4"
INPUT = "FFF2CC"
WHITE = "FFFFFF"
TEXT = "1F2933"
MUTED = "526670"
RED_FILL = "FCE8E6"
RED_TEXT = "B42318"
GREEN_FILL = "E7F4EA"
GREEN_TEXT = "17603A"
LIGHT_BORDER = "CFD8DE"

SHEETS = [
    ("填写说明", "填写说明", "本工作簿用于收集物业巡检小程序一期的具体规则、人员和审批信息。黄色单元格由主管填写，灰色单元格为已有信息。", "B:F"),
    ("表0-上报范围", "表 0 上报范围与人数", "已确认所有保安秩序员均可上报；花名册记载秩序线 7 人。具体部门名称、岗位名称和人员账号待核对。", "B:I"),
    ("表A-处理派单", "表 A 处理岗位与派单规则", "首接岗位负责接报或二次分派，不自动等于最终处理人。真实派单须经业务负责人核定。", "B:I"),
    ("表B-独立验收", "表 B 逐单验收岗位与人员", "来源文件未定义验收权限。验收人必须与实际处理人不同；冲突时保持待验收并提醒主管。", "B:H"),
    ("表C-时限升级", "表 C 处理时限与超时升级", "计时从服务端生成工单开始。预案已有节点可作为候选，完整处理时限和提醒节奏仍需填写。", "B:I"),
    ("巡检与紧急配置", "巡检要求与紧急配置", "主管可修改日、周、月巡检提交要求、紧急事项清单、紧急联系人及可打印记录字段。", "B:I"),
    ("主管组织确认", "主管组织核定与签字", "本页事项需要主管组织相关责任人确认、授权、审核或签字，不能由主编表人自行代替。", "B:G"),
]


def style_title(ws, title: str, note: str, last_col: str) -> None:
    ws.sheet_view.showGridLines = False
    ws.column_dimensions["A"].width = 2.72
    ws["B2"] = title
    ws["B2"].font = Font(name="Microsoft YaHei", size=14, bold=True, color=PRIMARY)
    ws["B3"] = ws.title
    ws["B3"].font = Font(name="Microsoft YaHei", size=9, color=MUTED)
    end = f"{last_col}2"
    for row in ws[f"B2:{end}"]:
        for cell in row:
            cell.border = Border(bottom=Side(style="thin", color=SECONDARY))
    ws.merge_cells(f"B5:{last_col}5")
    ws["B5"] = note
    ws["B5"].font = Font(name="Microsoft YaHei", size=10, color=TEXT)
    ws["B5"].alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    ws.row_dimensions[5].height = 32
    ws.freeze_panes = "B6"


def style_header(ws, row: int, start_col: int, end_col: int) -> None:
    for col in range(start_col, end_col + 1):
        cell = ws.cell(row=row, column=col)
        cell.fill = PatternFill("solid", fgColor=PRIMARY)
        cell.font = Font(name="Microsoft YaHei", size=10, bold=True, color=WHITE)
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = Border(
            left=Side(style="thin", color=WHITE),
            right=Side(style="thin", color=WHITE),
            bottom=Side(style="thin", color=WHITE),
        )
    ws.row_dimensions[row].height = 28


def style_body(ws, min_row: int, max_row: int, start_col: int, end_col: int) -> None:
    for row in ws.iter_rows(min_row=min_row, max_row=max_row, min_col=start_col, max_col=end_col):
        for cell in row:
            cell.font = Font(name="Microsoft YaHei", size=10, color=TEXT)
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            cell.border = Border(bottom=Side(style="hair", color=LIGHT_BORDER))
    for r in range(min_row, max_row + 1):
        ws.row_dimensions[r].height = 34


def mark_input(ws, cells) -> None:
    if isinstance(cells, str):
        cells = [cells]
    for ref in cells:
        cell = ws[ref]
        cell.fill = PatternFill("solid", fgColor=INPUT)
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)


def mark_readonly(ws, cells) -> None:
    if isinstance(cells, str):
        cells = [cells]
    for ref in cells:
        ws[ref].fill = PatternFill("solid", fgColor="F2F2F2")


def add_status_rules(ws, status_col: str, start_row: int, end_row: int) -> None:
    rng = f"{status_col}{start_row}:{status_col}{end_row}"
    ws.conditional_formatting.add(
        rng,
        FormulaRule(
            formula=[f'OR({status_col}{start_row}="",{status_col}{start_row}="待填",{status_col}{start_row}="待核定")'],
            fill=PatternFill("solid", fgColor=RED_FILL),
            font=Font(name="Microsoft YaHei", size=10, bold=True, color=RED_TEXT),
        ),
    )
    ws.conditional_formatting.add(
        rng,
        FormulaRule(
            formula=[f'OR({status_col}{start_row}="已确认",{status_col}{start_row}="已核定",{status_col}{start_row}="已完成")'],
            fill=PatternFill("solid", fgColor=GREEN_FILL),
            font=Font(name="Microsoft YaHei", size=10, bold=True, color=GREEN_TEXT),
        ),
    )


def add_dropdown(ws, formula: str, cells: str) -> None:
    dv = DataValidation(type="list", formula1=f'"{formula}"', allow_blank=True)
    dv.error = "请从下拉列表中选择。"
    dv.errorTitle = "输入不符合要求"
    ws.add_data_validation(dv)
    dv.add(cells)


def set_widths(ws, widths: dict[str, float]) -> None:
    for col, width in widths.items():
        ws.column_dimensions[col].width = width


def write_rows(ws, start_row: int, rows: list[list]) -> int:
    for r, values in enumerate(rows, start=start_row):
        for c, value in enumerate(values, start=2):
            ws.cell(row=r, column=c, value=value)
    return start_row + len(rows) - 1


wb = Workbook()
wb.remove(wb.active)
wb.calculation = CalcProperties(
    calcMode="autoNoTable",
    fullCalcOnLoad=True,
    iterate=True,
    iterateCount=100,
    iterateDelta=0.001,
)

# 填写说明
ws = wb.create_sheet("填写说明")
style_title(ws, "填写说明", "本工作簿用于收集物业巡检小程序一期的具体规则、人员和审批信息。黄色单元格由主管填写，灰色单元格为已有信息。", "F")
set_widths(ws, {"B": 13, "C": 30, "D": 42, "E": 26, "F": 26})
intro_headers = ["步骤", "工作表", "填写内容", "填写人", "确认人", "注意事项"]
for c, value in enumerate(intro_headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 7)
intro_rows = [
    ["1", "表0-上报范围", "核对部门、岗位、人数和试点上报人", "主管", "业务负责人", "人员账号和企微 UserId 留在受限后台"],
    ["2", "表A-处理派单", "补齐处理岗位、人员、替班和适用范围", "主管", "业务负责人", "接报岗位不自动等于最终处理人"],
    ["3", "表B-独立验收", "补齐验收岗位、人员和替班", "主管", "业务负责人", "处理人不能验收自己的工单"],
    ["4", "表C-时限升级", "补齐处理时限、提醒节奏、升级路径", "主管", "业务负责人", "预案节点可作候选，仍需核定"],
    ["5", "巡检与紧急配置", "补齐巡检要求、紧急事项、电话和打印字段", "主管", "对应责任人", "号码只在受控环境维护"],
    ["6", "主管组织确认", "推动授权、消防标准、模板审核与试点签字", "主管组织", "各责任人", "主管不能代替其他责任人签字"],
    ["7", "巡检与紧急配置-后台流程配置", "确认后台配置入口、AI 默认草稿、确认方式和版本规则", "主管", "业务负责人", "未确认草稿不能真实派单"],
]
end = write_rows(ws, 7, intro_rows)
style_body(ws, 7, end, 2, 7)

ws.merge_cells("B15:G15")
ws["B15"] = "使用规则"
ws["B15"].fill = PatternFill("solid", fgColor=PALE)
ws["B15"].font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
rules = [
    "黄色单元格是可以填写的内容；灰色单元格是当前 PRD 或来源文件中已有的信息。",
    "公开仓库不保存姓名、手机号、企微 UserId 和企业凭证；这些字段填写在受限后台或内部副本。",
    "状态列使用“待填、已填、待核定、已核定、待签字、已签字”等固定选项。",
    "本工作簿是沟通与收集表，完成签字并同步到受限后台后，PRD 才能进入冻结流程。",
    "流程规则可在小程序后台由主管直接填写；AI 先按现有通知流程和应急预案生成岗位级默认草稿，业务负责人确认后才正式启用。",
]
for i, text in enumerate(rules, start=16):
    ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=6)
    ws.cell(row=i, column=2, value=f"{i - 15}. {text}")
    ws.cell(row=i, column=2).font = Font(name="Microsoft YaHei", size=10, color=TEXT)
    ws.cell(row=i, column=2).alignment = Alignment(vertical="center", wrap_text=True)
    ws.row_dimensions[i].height = 22

# 表 0
ws = wb.create_sheet("表0-上报范围")
style_title(ws, "表 0 上报范围与人数", "已确认所有保安秩序员均可上报；花名册记载秩序线 7 人。具体部门名称、岗位名称和人员账号待核对。", "I")
set_widths(ws, {"B": 9, "C": 24, "D": 24, "E": 16, "F": 30, "G": 18, "H": 20, "I": 18})
headers = ["编号", "条线", "部门（正式名称）", "岗位（正式名称）", "在岗人数", "可上报内容", "试点上报人", "状态", "生效日期"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 10)
rows = [
    ["0-1", "秩序", None, None, 7, "日常巡检与随手拍", None, "待填", None],
    ["0-2", "其他部门", None, None, None, "待业务负责人确认", None, "待填", None],
]
end = write_rows(ws, 7, rows)
style_body(ws, 7, end, 2, 10)
mark_readonly(ws, ["B7", "B8", "C7", "F7", "F8", "G7", "G8"])
mark_input(ws, ["D7", "D8", "E7", "E8", "H7", "H8", "I7", "I8", "J7", "J8"])
add_dropdown(ws, "待填,已填,待核定,已核定", "I7:I8")
add_status_rules(ws, "I", 7, 8)
ws.merge_cells("B11:J11")
ws["B11"] = "说明：花名册共 13 人，其中管理岗 2 人、秩序线 7 人、保洁 3 人、客服 1 人；13 人不是一期上报人数。具体人员姓名和企微 UserId 不写入本表。"
ws["B11"].alignment = Alignment(wrap_text=True, vertical="center")
ws["B11"].font = Font(name="Microsoft YaHei", size=10, color=MUTED)
ws.row_dimensions[11].height = 34

# 表 A
ws = wb.create_sheet("表A-处理派单")
style_title(ws, "表 A 处理岗位与派单规则", "首接岗位负责接报或二次分派，不自动等于最终处理人。真实派单须经业务负责人核定。", "I")
set_widths(ws, {"B": 9, "C": 24, "D": 34, "E": 44, "F": 28, "G": 30, "H": 14, "I": 16})
headers = ["编号", "条线或事件", "首接岗位（已有）", "正式处理岗位候选（已有）", "主处理人（受限后台填）", "适用问题/区域/分级", "替班人及生效日期", "状态", "确认人"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 10)
rows = [
    ["A-01", "秩序通知", "秩序队长", "秩序队长首接，分派具体秩序员；物业经理同期知会", None, "全园区一般秩序问题；区域和分级待填", None, "待填", None],
    ["A-02", "工程通知", "物业方工程主管", "工程主管组织处理并联系外协维保", None, "全园区工程问题；外协设备范围待填", None, "待填", None],
    ["A-03", "保洁通知", "客服专员", "客服专员首接，分派具体保洁员；超时转客服主管", None, "全园区保洁问题；区域和分级待填", None, "待填", None],
    ["A-04", "客服通知", "客服专员", "客服专员处理；超时转客服主管", None, "全园区客服问题；区域和分级待填", None, "待填", None],
    ["A-05", "突发事件总流程", "监控中心", "物业经理判断是否可自行处理；应急分队参与", None, "全园区突发事件；可执行清单待填", None, "待填", None],
    ["A-06", "断水/断电", "当班人员", "机电主管判断原因；工程部抢修，客服告知，保安主管维持秩序", None, "供水供电故障；内外部原因分级待填", None, "待填", None],
    ["A-07", "消防/火警", "监控中心、物业经理、当值人员", "保安主管组织扑救；物业经理启动程序；误报由监控中心反馈工程部", None, "全园区消防事件；火警和误报分级待填", None, "待填", None],
    ["A-08", "电梯困人", "监控室", "工程部通知维保，工程主管到场查看并组织解救", None, "电梯困人；楼宇和电梯编号待填", None, "待填", None],
    ["A-09", "高空坠物/坠落物", "秩序值班室", "秩序队长警戒；工程主管/工程岗排险；物业经理上报；客服通知商户", None, "归档预案表 16~18；Ⅰ/Ⅱ/Ⅲ级区域待核定", None, "待填", None],
    ["A-10", "其他预案事件", "相关部门", "工程部、保安部、保洁部、客服按预案分头处置", None, "暴风雨、堵塞、爆管、停车事故；部位清单待填", None, "待填", None],
    ["A-11", "异常兜底", "无", "无有效处理人/验收人时进入主管待分配队列", "兜底处理人、兜底验收人及后台管理员待填", "全园区所有工单；企微身份未通过或在岗人员缺失时启用", None, "待填", None],
]
end = write_rows(ws, 7, rows)
style_body(ws, 7, end, 2, 10)
mark_readonly(ws, [f"B{r}" for r in range(7, end + 1)] + [f"C{r}" for r in range(7, end + 1)] + [f"D{r}" for r in range(7, end + 1)] + [f"E{r}" for r in range(7, end + 1)])
mark_input(ws, [f"F{r}" for r in range(7, end + 1)] + [f"G{r}" for r in range(7, end + 1)] + [f"H{r}" for r in range(7, end + 1)] + [f"J{r}" for r in range(7, end + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定,待签字,已签字", f"I7:I{end}")
add_status_rules(ws, "I", 7, end)

# 表 B
ws = wb.create_sheet("表B-独立验收")
style_title(ws, "表 B 逐单验收岗位与人员", "来源文件未定义验收权限。验收人必须与实际处理人不同；冲突时保持待验收并提醒主管。", "H")
set_widths(ws, {"B": 9, "C": 25, "D": 34, "E": 28, "F": 28, "G": 14, "H": 18})
headers = ["编号", "条线或工单", "验收岗位候选（已有）", "验收人/替班人（受限后台填）", "独立性与生效日期", "业务负责人确认", "状态", "生效日期"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 9)
rows = [
    ["B-01", "秩序", "秩序队长；备选物业经理", None, None, None, "待填", None],
    ["B-02", "工程", "物业方工程主管；备选物业经理", None, None, None, "待填", None],
    ["B-03", "保洁", "客服主管；备选物业经理", None, None, None, "待填", None],
    ["B-04", "客服", "客服主管；备选物业经理", None, None, None, "待填", None],
    ["B-05", "突发事件/跨条线", "物业经理；物业经理为处理人时另指定独立岗位", None, None, None, "待填", None],
]
end = write_rows(ws, 7, rows)
style_body(ws, 7, end, 2, 9)
mark_readonly(ws, [f"B{r}" for r in range(7, end + 1)] + [f"C{r}" for r in range(7, end + 1)] + [f"D{r}" for r in range(7, end + 1)])
mark_input(ws, [f"E{r}" for r in range(7, end + 1)] + [f"F{r}" for r in range(7, end + 1)] + [f"G{r}" for r in range(7, end + 1)] + [f"I{r}" for r in range(7, end + 1)])
add_dropdown(ws, "待填,已填,待核对,已核定,待签字,已签字", f"H7:H{end}")
add_status_rules(ws, "H", 7, end)

# 表 C
ws = wb.create_sheet("表C-时限升级")
style_title(ws, "表 C 处理时限与超时升级", "计时从服务端生成工单开始。预案已有节点可作为候选，完整处理时限和提醒节奏仍需填写。", "I")
set_widths(ws, {"B": 9, "C": 25, "D": 38, "E": 22, "F": 38, "G": 28, "H": 14, "I": 16})
headers = ["编号", "条线或规则", "已有节点/升级路径", "处理完成时限", "提醒节奏", "超时升级到", "终级上报对象/生效日期", "状态", "确认人"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 10)
rows = [
    ["C-01", "秩序（一般通知）", "秩序队长 → 物业经理", None, None, "秩序队长 → 物业经理", None, "待填", None],
    ["C-02", "工程（一般通知）", "物业方工程主管 → 物业经理", None, None, "物业方工程主管 → 物业经理", None, "待填", None],
    ["C-03", "保洁/客服（一般通知）", "客服主管 → 物业经理", None, None, "客服主管 → 物业经理", None, "待填", None],
    ["C-04", "消防/火警", "现场确认、扑救和启动程序即时执行", None, None, "保安主管 → 物业经理 → 消防应急部门", None, "待填", None],
    ["C-05", "电梯困人", "工程主管 2 分钟到场", None, None, "物业经理 → 电梯维保 → 必要时消防应急部门", None, "待填", None],
    ["C-06", "高空坠物", "Ⅰ级立即启动；Ⅱ级 30 分钟警戒排险、当日初查；Ⅲ级当日消除或封闭", None, None, "秩序队长/值班室 → 物业经理 → 运营/总经理", None, "待填", None],
    ["C-07", "突发事件总流程", "物业经理即时判断能否自行处理", None, None, "物业经理 → 应急分队 → 公安及有关部门", None, "待填", None],
    ["C-08", "验收驳回返工", "验收驳回后回到处理中", "返工处理时限待填", "返工提醒节奏待填", None, "生效日期待填", "待填", None],
    ["C-09", "通知失败兜底", "通知失败保留后台待办", None, None, "人工兜底对象待填", "生效日期待填", "待填", None],
]
end = write_rows(ws, 7, rows)
style_body(ws, 7, end, 2, 10)
mark_readonly(ws, [f"B{r}" for r in range(7, end + 1)] + [f"C{r}" for r in range(7, end + 1)] + [f"D{r}" for r in range(7, end + 1)] + [f"G{r}" for r in range(7, end + 1)])
mark_input(ws, [f"E{r}" for r in range(7, end + 1)] + [f"F{r}" for r in range(7, end + 1)] + [f"H{r}" for r in range(7, end + 1)] + [f"I{r}" for r in range(7, end + 1)] + [f"J{r}" for r in range(7, end + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定,待签字,已签字", f"I7:I{end}")
add_status_rules(ws, "I", 7, end)

# 巡检与紧急配置
ws = wb.create_sheet("巡检与紧急配置")
style_title(ws, "巡检要求与紧急配置", "主管可修改日、周、月巡检提交要求、紧急事项清单、紧急联系人及可打印记录字段。", "I")
set_widths(ws, {"B": 9, "C": 20, "D": 34, "E": 28, "F": 24, "G": 24, "H": 14, "I": 16})

ws.merge_cells("B6:I6")
ws["B6"] = "巡检频次与提交要求"
ws["B6"].fill = PatternFill("solid", fgColor=PALE)
ws["B6"].font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
headers = ["编号", "日/周/月频次", "检查项", "参与人", "照片与说明要求", "判定标准", "状态", "生效日期"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=7, column=c, value=value)
style_header(ws, 7, 2, 9)
rows = [
    ["P-01", "日频次", None, None, None, None, "待填", None],
    ["P-02", "周频次", None, None, None, None, "待填", None],
    ["P-03", "月频次", None, None, None, None, "待填", None],
    ["P-04", "照片压缩", "所有巡检与随手拍照片", "全部上报人", "最大尺寸、文件体积和清晰度要求待填", "弱网实测后确定，不能压到无法辨认问题", "待填", None],
]
end = write_rows(ws, 8, rows)
style_body(ws, 8, end, 2, 9)
mark_input(ws, [f"D{r}" for r in range(8, end + 1)] + [f"E{r}" for r in range(8, end + 1)] + [f"F{r}" for r in range(8, end + 1)] + [f"G{r}" for r in range(8, end + 1)] + [f"I{r}" for r in range(8, end + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定", f"H8:H{end}")
add_status_rules(ws, "H", 8, end)

section = end + 2
ws.merge_cells(start_row=section, start_column=2, end_row=section, end_column=9)
ws.cell(row=section, column=2, value="紧急事项与联系人")
ws.cell(row=section, column=2).fill = PatternFill("solid", fgColor=PALE)
ws.cell(row=section, column=2).font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
headers = ["编号", "事项", "判定条件", "联系对象", "联系电话（受控填写）", "生效时间", "状态", "确认人"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=section + 1, column=c, value=value)
style_header(ws, section + 1, 2, 9)
rows = [
    ["U-01", "紧急事项清单", "着火、爆水管、消防设备机房故障、人员伤亡等候选待核定", None, None, None, "待填", None],
    ["U-02", "非常紧急清单", "候选事件待主管按预案核定", None, None, None, "待填", None],
    ["U-03", "主管与应急热线", "非常紧急时弹出面板，点击后跳转手机拨号", None, None, None, "待填", None],
]
end2 = write_rows(ws, section + 2, rows)
style_body(ws, section + 2, end2, 2, 9)
mark_input(ws, [f"E{r}" for r in range(section + 2, end2 + 1)] + [f"F{r}" for r in range(section + 2, end2 + 1)] + [f"G{r}" for r in range(section + 2, end2 + 1)] + [f"I{r}" for r in range(section + 2, end2 + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定", f"H{section + 2}:H{end2}")
add_status_rules(ws, "H", section + 2, end2)

section = end2 + 2
ws.merge_cells(start_row=section, start_column=2, end_row=section, end_column=9)
ws.cell(row=section, column=2, value="可打印记录字段")
ws.cell(row=section, column=2).fill = PatternFill("solid", fgColor=PALE)
ws.cell(row=section, column=2).font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
headers = ["编号", "记录类型", "打印字段", "签名位置", "打印份数", "归档方式", "状态", "责任人"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=section + 1, column=c, value=value)
style_header(ws, section + 1, 2, 9)
rows = [
    ["N-01", "巡检记录", None, None, None, None, "待填", None],
    ["N-02", "工单与验收记录", None, None, None, None, "待填", None],
    ["N-03", "整改通知书", None, None, None, None, "待填", None],
    ["N-04", "通知书填写规则", "责任归属、收件人、整改要求、期限、复查人、签署方式", None, None, None, "待填", None],
    ["N-05", "通知书审核下发", "主管审核后下发；谁审核、谁下发、谁签收待核定", None, None, None, "待填", None],
]
end3 = write_rows(ws, section + 2, rows)
style_body(ws, section + 2, end3, 2, 9)
mark_input(ws, [f"D{r}" for r in range(section + 2, end3 + 1)] + [f"E{r}" for r in range(section + 2, end3 + 1)] + [f"F{r}" for r in range(section + 2, end3 + 1)] + [f"G{r}" for r in range(section + 2, end3 + 1)] + [f"I{r}" for r in range(section + 2, end3 + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定", f"H{section + 2}:H{end3}")
add_status_rules(ws, "H", section + 2, end3)

section = end3 + 2
ws.merge_cells(start_row=section, start_column=2, end_row=section, end_column=9)
ws.cell(row=section, column=2, value="后台流程配置与 AI 默认草稿")
ws.cell(row=section, column=2).fill = PatternFill("solid", fgColor=PALE)
ws.cell(row=section, column=2).font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
headers = ["编号", "配置环节", "PRD 已确认约定", "需要填写或确认的内容", "填写人", "责任人 / 确认人", "状态", "生效日期"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=section + 1, column=c, value=value)
style_header(ws, section + 1, 2, 9)
rows = [
    ["X-01", "后台配置入口", "主管可在小程序后台直接填写并确认流程；正式以后台为准，本工作簿只作启动前核对工具", "后台账号、可见范围和配置页权限", "管理员", "业务负责人", "待填", None],
    ["X-02", "AI 默认草稿", "AI 只按现有通知流程、应急预案和表 0/A/B/C 方向生成岗位级候选；不虚构人名、电话、企微 UserId、区域、时限或阈值", "确认启用哪些默认规则和待填字段展示方式", "主管", "业务负责人", "待填", None],
    ["X-03", "主管后台修改", "主管补齐部门、岗位、人员、区域、频次、时限、升级路径和联系方式；界面区分 AI 建议值与人工核定值", "确认可修改字段、提示方式和修改留痕", "主管", "业务负责人", "待填", None],
    ["X-04", "业务负责人确认", "派单、验收权限、分级、时限和紧急联系必须经业务负责人确认后启用", "确认签字方式、确认人和生效日期", "业务负责人", "业务负责人", "待签字", None],
    ["X-05", "未确认草稿管控", "草稿只能预览和演示；不能真实派单、自动判消防合格或下发整改通知书；缺必填项时保存草稿并提示", "确认预览范围、提示文案和禁用规则", "技术负责人", "业务负责人", "待核定", None],
    ["X-06", "版本与规则快照", "保存版本号、修改人、时间、旧值和新值、生效日期；工单保存派单时实际使用的规则快照", "确认版本保留期和查询权限", "技术负责人", "业务负责人", "待核定", None],
    ["X-07", "敏感信息边界", "电话和企微 UserId 只在受限后台维护，不进公开 PRD、仓库或无权限页面", "确认受控后台访问权限和导出限制", "管理员", "业务负责人", "待核定", None],
]
end4 = write_rows(ws, section + 2, rows)
style_body(ws, section + 2, end4, 2, 9)
mark_readonly(ws, [f"B{r}" for r in range(section + 2, end4 + 1)] + [f"C{r}" for r in range(section + 2, end4 + 1)] + [f"D{r}" for r in range(section + 2, end4 + 1)] + [f"F{r}" for r in range(section + 2, end4 + 1)])
mark_input(ws, [f"E{r}" for r in range(section + 2, end4 + 1)] + [f"G{r}" for r in range(section + 2, end4 + 1)] + [f"I{r}" for r in range(section + 2, end4 + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定,待签字,已签字", f"H{section + 2}:H{end4}")
add_status_rules(ws, "H", section + 2, end4)

# 主管组织确认
ws = wb.create_sheet("主管组织确认")
style_title(ws, "主管组织核定与签字", "本页事项需要主管组织相关责任人确认、授权、审核或签字，不能由主编表人自行代替。", "G")
set_widths(ws, {"B": 9, "C": 32, "D": 34, "E": 34, "F": 25, "G": 14, "H": 16})
headers = ["编号", "待确认事项", "当前状态", "需要完成的动作", "责任人", "状态", "完成日期"]
for c, value in enumerate(headers, start=2):
    ws.cell(row=6, column=c, value=value)
style_header(ws, 6, 2, 8)
rows = [
    ["S-01", "业务范围与开发路线", "方向已确认，尚未签字", "确认自研路线、一期范围、上线目标并签字", "业务负责人、技术负责人", "待签字", None],
    ["S-02", "企微企业清单", "尚未完成授权核对", "列出首批接入的子公司、企业名称和负责人", "主管整理，各企业确认", "待填", None],
    ["S-03", "跨子公司企微授权", "未完成", "每家子公司企微管理员分别完成小程序关联和授权", "各子公司企微管理员", "待填", None],
    ["S-04", "人员角色绑定", "未完成", "核对企业、UserId、员工、岗位、权限和生效时间", "小程序后台管理员", "待填", None],
    ["S-05", "消防部位—等级—阈值表", "园区台账缺失", "按具体部位逐项核定防火门、消防设备等判定标准", "消防安全责任人、工程主管", "待核定", None],
    ["S-06", "消防人工复核名单", "尚未指定", "确定待核定项目的复核人和最终签字人", "主管组织，消防责任人确认", "待填", None],
    ["S-07", "纸质与电子记录", "尚未决定", "确认电子记录能否替代纸质记录及并存或停用", "消防安全责任人、业务负责人", "待核定", None],
    ["S-08", "记录保存年限", "尚未确定", "确定消防、巡检、工单及照片的保存年限和处理方式", "消防安全责任人", "待核定", None],
    ["S-09", "签名形式", "尚未确定", "确认手写、电子或打印后签字的具体方式", "消防安全责任人", "待核定", None],
    ["S-10", "整改通知书模板审查", "未完成", "删除失效的物权法措辞，核对事实依据、期限和下发权限", "法务、消防安全责任人", "待核定", None],
    ["S-11", "三周试点场景", "尚未确定", "选定 1 个真实场景、起止日期和参与账号", "主管、业务负责人", "待填", None],
    ["S-12", "试点通过标准", "尚未细化", "明确完成率、超时率、打印完整性和问题关闭率", "业务负责人", "待填", None],
    ["S-13", "试点验收签字", "尚未签字", "三周后签字决定继续、修改或停止", "主管、业务负责人", "待签字", None],
    ["S-14", "云环境数据模式", "档案存在冲突", "确认实际数据库模式，避免与原设计不一致", "技术负责人", "待核定", None],
    ["S-15", "方案适配比较结论", "尚未形成", "对自研路线与方案适配比较形成正式结论", "业务负责人、技术负责人", "待核定", None],
    ["S-16", "跨企业登录实测", "未完成", "用各子公司真实账号验证多企业换会话和识别流程", "项目管理员、各企业管理员", "待填", None],
    ["S-17", "消防自动判定范围", "尚未限定", "逐项确认哪些检查项可自动判定，其余保持人工复核", "消防安全责任人、工程主管", "待核定", None],
    ["S-18", "防火门逐项核定", "园区部位台账缺失", "按设置部位、设计文件、适用标准逐项核对等级和检查方法", "消防安全责任人", "待核定", None],
    ["S-19", "通知书审核下发规则", "尚未确认", "确定谁审核、谁下发、谁签收及不得下发的情形", "主管、法务/消防责任人", "待核定", None],
    ["S-20", "后台配置与 AI 默认草稿", "方向已确认", "业务负责人确认后台配置、AI 草稿、版本规则和受控后台权限", "业务负责人、技术负责人", "待签字", None],
]
end = write_rows(ws, 7, rows)
style_body(ws, 7, end, 2, 8)
mark_readonly(ws, [f"B{r}" for r in range(7, end + 1)] + [f"C{r}" for r in range(7, end + 1)] + [f"D{r}" for r in range(7, end + 1)] + [f"E{r}" for r in range(7, end + 1)])
mark_input(ws, [f"F{r}" for r in range(7, end + 1)] + [f"H{r}" for r in range(7, end + 1)])
add_dropdown(ws, "待填,已填,待核定,已核定,待签字,已签字,已完成", f"G7:G{end}")
add_status_rules(ws, "G", 7, end)

ws = wb["填写说明"]
ws.merge_cells("B20:F20")
ws["B20"] = "本次补充"
ws["B20"].fill = PatternFill("solid", fgColor=PALE)
ws["B20"].font = Font(name="Microsoft YaHei", size=11, bold=True, color=PRIMARY)
extra_notes = [
    "表 A 补充了无在岗处理人/验收人时的异常兜底规则。",
    "表 C 补充了验收驳回返工时限和通知失败兜底对象。",
    "巡检与紧急配置补充了照片压缩标准、通知书填写规则和审核下发规则。",
    "主管组织确认补充了方案适配比较、跨企业登录实测、消防自动判定范围、防火门逐项核定及通知书下发规则。",
    "巡检与紧急配置新增后台流程配置和 AI 默认草稿；主管可在后台修改，业务负责人确认后才正式启用。",
    "主管组织确认新增后台配置与 AI 默认草稿的签字事项。",
]
for i, text in enumerate(extra_notes, start=21):
    ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=6)
    ws.cell(row=i, column=2, value=text)
    ws.cell(row=i, column=2).font = Font(name="Microsoft YaHei", size=10, color=TEXT)
    ws.cell(row=i, column=2).alignment = Alignment(vertical="center", wrap_text=True)
    ws.row_dimensions[i].height = 22

for ws in wb.worksheets:
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.orientation = "landscape"
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.page_margins.left = 0.25
    ws.page_margins.right = 0.25
    ws.page_margins.top = 0.25
    ws.page_margins.bottom = 0.25

normal = wb._named_styles[0]
normal.font.name = "Microsoft YaHei"
normal.font.sz = 10

for ws in wb.worksheets:
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row, min_col=1, max_col=ws.max_column):
        for cell in row:
            if cell.value is not None:
                current = cell.font
                cell.font = Font(
                    name="Microsoft YaHei",
                    size=current.sz or 10,
                    bold=current.bold,
                    italic=current.italic,
                    color=current.color,
                )
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row, min_col=1, max_col=ws.max_column):
        for cell in row:
            if cell.alignment.vertical is None:
                cell.alignment = Alignment(
                    horizontal=cell.alignment.horizontal,
                    vertical="center",
                    wrap_text=cell.alignment.wrap_text,
                )

wb.active = 0
wb.properties.title = "物业巡检小程序一期主管确认填写表"
wb.properties.subject = "V0.5 PRD 待填写与待确认事项"
wb.properties.creator = "内部运营小程序项目"
wb.properties.created = datetime(2026, 12, 10)
wb.save(OUTPUT)

# The bundled Windows Python lacks os.fchmod, which the supplied style helper
# uses when rewriting an XLSX. Apply the same helper's conversion locally.
import os
import shutil
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
from lxml import etree as ET

S = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"


def clone(info: ZipInfo) -> ZipInfo:
    result = ZipInfo(info.filename, date_time=info.date_time)
    result.compress_type = info.compress_type or ZIP_DEFLATED
    result.external_attr = info.external_attr
    result.create_system = info.create_system
    return result


def apply_style_parts(path: Path) -> None:
    temp = None
    try:
        # Some Windows file views keep a short handle on the destination, so
        # write a plain temporary sibling and move it into place afterwards.
        temp = path.with_name("." + path.name + ".style.tmp")
        with ZipFile(path) as source:
            replacements: dict[str, bytes] = {}
            styles = ET.fromstring(source.read("xl/styles.xml"), ET.XMLParser(resolve_entities=False, no_network=True))
            fonts = styles.find(f"{S}fonts")
            for font in fonts:
                name = font.find(f"{S}name")
                if name is not None:
                    name.set("val", "Microsoft YaHei")
            normal_font_id = fonts[0].find(f"{S}name")
            if normal_font_id is not None:
                normal_font_id.set("val", "Microsoft YaHei")
            cell_xfs = styles.find(f"{S}cellXfs")
            for xf in cell_xfs:
                xf.set("applyAlignment", "1")
                alignment = xf.find(f"{S}alignment")
                if alignment is None:
                    alignment = ET.SubElement(xf, f"{S}alignment")
                alignment.set("vertical", "center")
            replacements["xl/styles.xml"] = ET.tostring(styles, encoding="UTF-8", xml_declaration=True)
            theme = ET.fromstring(source.read("xl/theme/theme1.xml"), ET.XMLParser(resolve_entities=False, no_network=True))
            scheme = theme.find(f"{A}themeElements/{A}fontScheme")
            for tag in ("majorFont", "minorFont"):
                latin = scheme.find(f"{A}{tag}/{A}latin")
                latin.set("typeface", "Microsoft YaHei")
            replacements["xl/theme/theme1.xml"] = ET.tostring(theme, encoding="UTF-8", xml_declaration=True)
            with ZipFile(temp, "w") as dest:
                dest.comment = source.comment
                for info in source.infolist():
                    data = replacements.get(info.filename)
                    if data is None:
                        with source.open(info) as original:
                            data = original.read()
                    dest.writestr(clone(info), data)
        # PowerShell's directory watcher can briefly deny os.replace on
        # Windows. Reading from the temporary file and saving with openpyxl
        # releases the old handle while preserving all authored features.
        with ZipFile(temp) as styled:
            payload = {name: styled.read(name) for name in styled.namelist()}
        with ZipFile(path, "w") as dest:
            for name, data in payload.items():
                dest.writestr(name, data)
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)


apply_style_parts(OUTPUT)
print(OUTPUT)
