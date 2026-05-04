import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Paper,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Print as PrintIcon,
  Download as DownloadIcon,
  Close as CloseIcon,
  PictureAsPdf as PdfIcon,
  Description as DocxIcon,
} from "@mui/icons-material";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
} from "docx";

interface PrintFormProps {
  open: boolean;
  onClose: () => void;
  rowData: any;
  tableName: string;
}

export const PrintForm: React.FC<PrintFormProps> = ({
  open,
  onClose,
  rowData,
  tableName,
}) => {
  if (!rowData) return null;

  // Форматирование даты
  const formatDate = (dateValue: any) => {
    if (!dateValue) return "—";
    try {
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return String(dateValue);
      return format(date, "dd.MM.yyyy", { locale: ru });
    } catch {
      return String(dateValue);
    }
  };

  // Получение отображаемого значения для связанных полей
  const formatRelationValue = (value: any): string => {
    if (!value) return "—";
    if (Array.isArray(value)) {
      if (value.length === 0) return "—";
      const names = value
        .map((v) => {
          if (typeof v === "object")
            return v.display_value || v.name || v.Вопрос || v.Name;
          return String(v);
        })
        .filter((v) => v);
      return names.join(", ");
    }
    if (typeof value === "object") {
      return (
        value.display_value || value.name || value.Вопрос || value.Name || "—"
      );
    }
    return String(value);
  };

  // Фильтрация полей для отображения
  const getDisplayFields = () => {
    if (!rowData) return [];
    return Object.keys(rowData)
      .filter((key) => !key.startsWith("_"))
      .filter((key) => !key.endsWith("_data"))
      .filter((key) => key !== "id");
  };

  // Экспорт в DOCX
  const handleExportDocx = async () => {
    const fields = getDisplayFields();
    const currentDate = format(new Date(), "dd.MM.yyyy HH:mm");

    // Создаем таблицу с данными
    const tableRows = [
      new TableRow({
        children: [
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Поле", bold: true })],
              }),
            ],
            width: { size: 30, type: WidthType.PERCENTAGE },
          }),
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: "Значение", bold: true })],
              }),
            ],
            width: { size: 70, type: WidthType.PERCENTAGE },
          }),
        ],
      }),
    ];

    for (const field of fields) {
      let value = rowData[field];
      if (field.includes("дата") || field.includes("Дата")) {
        value = formatDate(value);
      } else if (Array.isArray(value) || typeof value === "object") {
        value = formatRelationValue(value);
      } else if (!value) {
        value = "—";
      }

      tableRows.push(
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({ children: [new TextRun({ text: field })] }),
              ],
            }),
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: String(value) })],
                }),
              ],
            }),
          ],
        }),
      );
    }

    // Создаем документ
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            // Заголовок
            new Paragraph({
              children: [
                new TextRun({
                  text: "РЕЕСТР ДОКУМЕНТОВ",
                  bold: true,
                  size: 28,
                }),
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: tableName,
                  bold: true,
                  size: 24,
                }),
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
            }),

            // Информация о документе
            new Paragraph({
              children: [
                new TextRun({
                  text: "Информация о документе",
                  bold: true,
                  size: 22,
                }),
              ],
              spacing: { after: 200 },
            }),

            // Таблица с данными
            new Table({
              rows: tableRows,
              width: { size: 100, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1 },
                bottom: { style: BorderStyle.SINGLE, size: 1 },
                left: { style: BorderStyle.SINGLE, size: 1 },
                right: { style: BorderStyle.SINGLE, size: 1 },
              },
            }),

            // Пустая строка
            new Paragraph({ text: "", spacing: { after: 400 } }),

            // Подписи
            new Paragraph({
              children: [new TextRun({ text: "Подписи:", bold: true })],
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({ text: "Исполнитель: _________________________" }),
              ],
              spacing: { after: 100 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: "Руководитель: _________________________",
                }),
              ],
              spacing: { after: 400 },
            }),

            // Дата печати
            new Paragraph({
              children: [
                new TextRun({
                  text: `Дата формирования: ${currentDate}`,
                  size: 18,
                }),
              ],
              alignment: AlignmentType.CENTER,
            }),
          ],
        },
      ],
    });

    // Сохраняем документ
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tableName}_${rowData["Номер регистрации"] || "document"}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const printContent = document.getElementById("print-content");
    if (!printContent) return;

    const originalTitle = document.title;
    document.title = `${tableName} - ${rowData["Номер регистрации"] || "Документ"}`;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${document.title}</title>
            <meta charset="utf-8" />
            <style>
              body {
                font-family: 'Times New Roman', Times, serif;
                margin: 20mm;
                line-height: 1.4;
              }
              .header {
                text-align: center;
                margin-bottom: 20px;
              }
              .title {
                font-size: 18pt;
                font-weight: bold;
                margin-bottom: 10px;
              }
              .subtitle {
                font-size: 14pt;
                margin-bottom: 20px;
              }
              .info-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 20px;
              }
              .info-table td {
                padding: 8px;
                border: 1px solid #000;
                vertical-align: top;
              }
              .info-table td:first-child {
                width: 200px;
                font-weight: bold;
                background-color: #f5f5f5;
              }
              .signature {
                margin-top: 40px;
                display: flex;
                justify-content: space-between;
              }
              .footer {
                margin-top: 30px;
                text-align: center;
                font-size: 9pt;
              }
              @media print {
                body {
                  margin: 0;
                  padding: 15mm;
                }
                .no-print {
                  display: none;
                }
              }
            </style>
          </head>
          <body>
            ${printContent.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
    document.title = originalTitle;
  };

  const handleExportJson = () => {
    const fields = getDisplayFields();
    const data: Record<string, any> = {};

    fields.forEach((field) => {
      let value = rowData[field];
      if (field.includes("дата") || field.includes("Дата")) {
        value = formatDate(value);
      } else if (Array.isArray(value) || typeof value === "object") {
        value = formatRelationValue(value);
      }
      data[field] = value;
    });

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tableName}_${rowData["Номер регистрации"] || "document"}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const fields = getDisplayFields();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">📄 Печатная форма</Typography>
          <Box>
            <Tooltip title="Экспорт в DOCX">
              <IconButton
                onClick={handleExportDocx}
                size="small"
                sx={{ color: "#2E7D32" }}
              >
                <DocxIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="Печать">
              <IconButton onClick={handlePrint} size="small" color="primary">
                <PrintIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Box id="print-content">
          {/* Шапка документа */}
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Реестр документов
            </Typography>
            <Typography variant="subtitle1" sx={{ mt: 1 }}>
              {tableName}
            </Typography>
            <Divider sx={{ my: 2 }} />
          </Box>

          {/* Информация о документе */}
          <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2 }}>
              Информация о документе
            </Typography>
            <Grid container spacing={2}>
              {fields.map((field) => {
                let value = rowData[field];

                if (field.includes("дата") || field.includes("Дата")) {
                  value = formatDate(value);
                } else if (Array.isArray(value) || typeof value === "object") {
                  value = formatRelationValue(value);
                } else if (!value) {
                  value = "—";
                }

                return (
                  <React.Fragment key={field}>
                    <Grid item xs={12} sm={4}>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: "bold", color: "text.secondary" }}
                      >
                        {field}:
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={8}>
                      <Typography variant="body2">{String(value)}</Typography>
                    </Grid>
                  </React.Fragment>
                );
              })}
            </Grid>
          </Paper>

          {/* Подписи */}
          <Box sx={{ mt: 4, display: "flex", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="body2">
                Исполнитель: ___________________
              </Typography>
              <Typography variant="caption" color="text.secondary">
                (подпись)
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2">
                Руководитель: ___________________
              </Typography>
              <Typography variant="caption" color="text.secondary">
                (подпись)
              </Typography>
            </Box>
          </Box>

          {/* Дата печати */}
          <Box sx={{ mt: 4, textAlign: "center" }}>
            <Typography variant="caption" color="text.secondary">
              Дата печати: {format(new Date(), "dd.MM.yyyy HH:mm")}
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
        <Button
          onClick={handlePrint}
          variant="contained"
          startIcon={<PrintIcon />}
          sx={{ bgcolor: "#C17A60" }}
        >
          Печать
        </Button>
        <Button
          onClick={handleExportDocx}
          variant="contained"
          startIcon={<DocxIcon />}
          sx={{ bgcolor: "#2E7D32" }}
        >
          DOCX
        </Button>
      </DialogActions>
    </Dialog>
  );
};
