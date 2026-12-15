import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { PDFDocument } from 'pdf-lib';
import { PAPER_SHEETS, type PaperSheetKey } from '../constants/presets';

export interface ExportSheetPdfInput {
  sheetImageUri: string;
  paperSheet: PaperSheetKey;
  templateLabel?: string;
}

export interface ExportedPdfResult {
  uri: string;
  paperSheet: PaperSheetKey;
  widthPt: number;
  heightPt: number;
}

/**
 * Embeds a 300 DPI rendered JPEG sheet into an exact-dimension offline PDF
 * (4R = 288×432 pt, A4 = 595×842 pt) so print shops print true 1:1 physical sizes.
 */
export async function exportSheetAsPdf({
  sheetImageUri,
  paperSheet,
  templateLabel,
}: ExportSheetPdfInput): Promise<ExportedPdfResult> {
  const sheetSpec = PAPER_SHEETS[paperSheet];
  const imageFile = new File(sheetImageUri);
  const imageBytes = await imageFile.bytes();

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    templateLabel
      ? `CampusKit ID Sheet (${paperSheet} - ${templateLabel})`
      : `CampusKit ID Sheet (${paperSheet})`
  );
  pdfDoc.setCreator('CampusKit');
  pdfDoc.setProducer('CampusKit Offline PDF Engine');

  const embeddedImage = await pdfDoc.embedJpg(imageBytes);
  const page = pdfDoc.addPage([sheetSpec.widthPt, sheetSpec.heightPt]);

  page.drawImage(embeddedImage, {
    x: 0,
    y: 0,
    width: sheetSpec.widthPt,
    height: sheetSpec.heightPt,
  });

  const pdfBytes = await pdfDoc.save();
  const filename = `campuskit-${paperSheet.toLowerCase()}-${Date.now()}.pdf`;
  const outputFile = new File(Paths.cache, filename);
  outputFile.write(pdfBytes);

  return {
    uri: outputFile.uri,
    paperSheet,
    widthPt: sheetSpec.widthPt,
    heightPt: sheetSpec.heightPt,
  };
}

/**
 * Opens the native share sheet so students can send the print-ready PDF
 * directly to a print shop, Messenger, Drive, or wireless printer.
 */
export async function sharePdfFile(pdfUri: string): Promise<boolean> {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    return false;
  }

  await Sharing.shareAsync(pdfUri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Share or Print ID Photo PDF',
    UTI: 'com.adobe.pdf',
  });

  return true;
}
