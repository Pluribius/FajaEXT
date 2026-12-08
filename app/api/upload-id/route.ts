import { NextRequest, NextResponse } from 'next/server';

/**
 * Reusable Google Drive upload endpoint for both ID photos (`my_drive>PROYECTO_HAMACA>ID`)
 * and work proof documents (`my_drive>PROYECTO_HAMACA>BANAVIH`).
 * Names every file `<cleanId> <cleanFirst> <cleanLast>.<ext>`.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      documentType = 'id',
      idNumber,
      firstName,
      lastName,
      fullName,
      extension = 'jpg',
      dataUrl,
    } = body;

    const cleanId = String(idNumber || '').replace(/\D/g, '');
    let resolvedFirst = String(firstName || '').trim();
    let resolvedLast = String(lastName || '').trim();

    if (!resolvedFirst && fullName) {
      const parts = String(fullName).trim().split(/\s+/);
      resolvedFirst = parts[0] || '';
      resolvedLast = parts.slice(1).join(' ');
    }

    if (!cleanId || !resolvedFirst || !dataUrl) {
      return NextResponse.json(
        { success: false, error: 'Datos incompletos para subir documento.' },
        { status: 400 }
      );
    }

    const fileName = [cleanId, resolvedFirst, resolvedLast].filter(Boolean).join(' ') + `.${extension}`;
    const isWorkProof = documentType === 'work_proof';
    const targetPath = isWorkProof
      ? `my_drive>PROYECTO_HAMACA>BANAVIH > ${fileName}`
      : `my_drive>PROYECTO_HAMACA>ID > ${fileName}`;

    const accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN;
    const folderId = isWorkProof
      ? process.env.GOOGLE_DRIVE_BANAVIH_FOLDER_ID || process.env.GOOGLE_DRIVE_WORK_PROOF_FOLDER_ID
      : process.env.GOOGLE_DRIVE_ID_FOLDER_ID;

    if (!accessToken || !folderId) {
      return NextResponse.json({
        success: true,
        storedLocally: true,
        documentType,
        targetPath,
        fileName,
        url: dataUrl,
      });
    }

    const base64Data = String(dataUrl).replace(/^data:image\/\w+;base64,/, '');
    const fileBuffer = Buffer.from(base64Data, 'base64');

    const metadata = {
      name: fileName,
      parents: [folderId],
    };

    const boundary = 'fajaext_drive_boundary';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelim = `\r\n--${boundary}--`;

    const multipartBody = Buffer.concat([
      Buffer.from(
        `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}${delimiter}Content-Type: image/jpeg\r\nContent-Transfer-Encoding: base64\r\n\r\n`
      ),
      Buffer.from(fileBuffer.toString('base64')),
      Buffer.from(closeDelim),
    ]);

    const uploadRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return NextResponse.json(
        { success: false, error: `Error Google Drive: ${errText}` },
        { status: 502 }
      );
    }

    const driveFile = await uploadRes.json();
    return NextResponse.json({
      success: true,
      documentType,
      fileId: driveFile.id,
      fileName,
      targetPath,
      url: driveFile.webViewLink || dataUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error al subir imagen' },
      { status: 500 }
    );
  }
}
