import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import { captureCardCanvas, addCardCanvasToPdfPage } from './cardExportUtils';
import { formatCardDate, getDegreeAbbrevPT } from './cardHelpers';

interface MemberCardData {
  id: string;
  full_name: string;
  photo_url: string | null;
  cim_number: string | null;
  degree: string | null;
  cargo: string | null;
  lodge_position?: string | null;
  initiation_date: string | null;
  birth_date: string;
  member_status: string;
  lodges?: {
    name: string;
    city: string | null;
    state: string | null;
  } | null;
}

async function generateQRCodeDataURL(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width: 120,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    return '';
  }
}

export async function generateBatchCardsPDF(
  members: MemberCardData[],
  logoUrl: string,
  baseUrl: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (members.length === 0) return;

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  document.body.appendChild(container);

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [85.6, 53.98],
  });

  let isFirstPage = true;

  try {
    for (let i = 0; i < members.length; i++) {
      const member = members[i];
      onProgress?.(i + 1, members.length);

      const lodge = member.lodges;
      const lodgeInfo = lodge ? lodge.name : '-';
      const orienteInfo = lodge?.city && lodge?.state
        ? `${lodge.city} - ${lodge.state}`
        : (lodge?.city || '-');
      const cargoInfo = member.cargo || member.lodge_position || 'Membro';
      const validationUrl = `${baseUrl}/validar/${member.id}`;
      const isActive = member.member_status === 'active';

      const qrCodeDataUrl = await generateQRCodeDataURL(validationUrl);

      // Front card HTML (480x303 = exact 85.6:53.98 aspect ratio with safe breathing room)
      const frontHTML = `
        <div style="box-sizing: border-box; width: 480px; min-height: 303px; border-radius: 12px; overflow: hidden; position: relative; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); display: flex; flex-direction: column;">
          <div style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); opacity: 0.2; pointer-events: none;">
            <img src="${logoUrl}" style="height: 136px; width: 136px; object-fit: contain;" crossorigin="anonymous" />
          </div>
          <div style="box-sizing: border-box; flex: 1; display: flex; padding: 16px 18px; color: white; position: relative; z-index: 10; gap: 14px;">
            <div style="flex: 1; min-width: 0; display: flex; flex-direction: column;">
              <div style="margin-bottom: 12px;">
                <h1 style="font-size: 15px; line-height: 1.25; letter-spacing: 0.5px; color: #fbbf24; text-transform: uppercase; font-weight: bold; margin: 0;">
                  Cédula de Identidade Maçônica
                </h1>
                <p style="font-size: 11px; line-height: 1.25; color: rgba(251, 191, 36, 0.85); letter-spacing: 2px; margin: 2px 0 0 0;">G.O.I.B</p>
              </div>
              <div style="flex: 1; display: flex; flex-direction: column; gap: 9px;">
                <div>
                  <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.55); text-transform: uppercase; margin: 0 0 3px 0;">Nome completo</p>
                  <div style="border-bottom: 1px solid rgba(255,255,255,0.3); padding-bottom: 4px;">
                    <p style="font-size: 12.5px; line-height: 1.3; color: white; margin: 0; word-break: break-word;">${member.full_name}</p>
                  </div>
                </div>
                <div>
                  <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.55); text-transform: uppercase; margin: 0 0 3px 0;">Loja Maçônica</p>
                  <div style="border-bottom: 1px solid rgba(255,255,255,0.3); padding-bottom: 4px;">
                    <p style="font-size: 12px; line-height: 1.3; color: white; margin: 0; word-break: break-word;">${lodgeInfo}</p>
                  </div>
                </div>
                <div>
                  <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.55); text-transform: uppercase; margin: 0 0 3px 0;">Grau</p>
                  <div style="border-bottom: 1px solid rgba(255,255,255,0.3); padding-bottom: 4px;">
                    <p style="font-size: 12.5px; line-height: 1.3; color: #fcd34d; margin: 0;">${getDegreeAbbrevPT(member.degree)}</p>
                  </div>
                </div>
              </div>
              <div style="margin-top: auto; padding-top: 8px;">
                <p style="font-size: 7px; color: rgba(255,255,255,0.45); line-height: 1.3; margin: 0;">
                  Este cartão é seu documento pessoal para inscrição<br/>nas programações do Oriente.
                </p>
              </div>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 112px; flex-shrink: 0;">
              <div style="width: 96px; height: 116px; border-radius: 6px; overflow: hidden; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); margin-bottom: 8px;">
                ${member.photo_url
                  ? `<img src="${member.photo_url}" style="width: 100%; height: 100%; object-fit: cover;" crossorigin="anonymous" />`
                  : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.4); font-size: 24px;">?</div>`
                }
              </div>
              <div style="text-align: center;">
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.55); text-transform: uppercase; margin: 0;">CIM</p>
                <p style="font-size: 16px; line-height: 1.25; color: #fbbf24; font-weight: bold; margin: 2px 0 0 0;">${member.cim_number || '-'}</p>
              </div>
            </div>
          </div>
        </div>
      `;

      // Back card HTML (inline-block badge & generous box spacing so labels/values never collide)
      const backHTML = `
        <div style="box-sizing: border-box; width: 480px; min-height: 303px; border-radius: 12px; overflow: hidden; position: relative; background: linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%); display: flex; flex-direction: column;">
          <div style="position: absolute; right: 16px; top: 50%; transform: translateY(-50%); opacity: 0.1; pointer-events: none;">
            <img src="${logoUrl}" style="height: 160px; width: 160px; object-fit: contain;" crossorigin="anonymous" />
          </div>
          <div style="box-sizing: border-box; flex: 1; display: flex; flex-direction: column; padding: 16px 18px; color: white; position: relative; z-index: 10; gap: 10px;">
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
              <div>
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.65); text-transform: uppercase; margin: 0 0 6px 0;">Data de Iniciação</p>
                <div style="background: white; border-radius: 4px; padding: 4px 8px 8px 8px;">
                  <p style="font-size: 11px; line-height: 1.25; color: black; margin: 0;">${formatCardDate(member.initiation_date)}</p>
                </div>
              </div>
              <div>
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.65); text-transform: uppercase; margin: 0 0 6px 0;">Data de nascimento</p>
                <div style="background: white; border-radius: 4px; padding: 4px 8px 8px 8px;">
                  <p style="font-size: 11px; line-height: 1.25; color: black; margin: 0;">${formatCardDate(member.birth_date)}</p>
                </div>
              </div>
              <div>
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.65); text-transform: uppercase; margin: 0 0 6px 0;">Validade</p>
                <div style="background: white; border-radius: 4px; padding: 4px 8px 7px 8px;">
                  <p style="font-size: 8.5px; line-height: 1.25; color: black; margin: 0;">Válido enquanto<br/>membro ativo</p>
                </div>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
              <div style="min-width: 0;">
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.65); text-transform: uppercase; margin: 0 0 6px 0;">Cargo</p>
                <div style="background: white; border-radius: 4px; padding: 5px 8px 8px 8px; min-height: 30px; display: flex; align-items: center;">
                  <p style="font-size: 10.5px; line-height: 1.25; color: black; margin: 0; word-break: break-word;">${cargoInfo}</p>
                </div>
              </div>
              <div style="min-width: 0;">
                <p style="font-size: 8.5px; line-height: 1.2; color: rgba(255,255,255,0.65); text-transform: uppercase; margin: 0 0 6px 0;">Oriente</p>
                <div style="background: white; border-radius: 4px; padding: 5px 8px 8px 8px; min-height: 30px; display: flex; align-items: center;">
                  <p style="font-size: 10.5px; line-height: 1.25; color: black; margin: 0; word-break: break-word;">${orienteInfo}</p>
                </div>
              </div>
            </div>
            <div style="text-align: center; flex: 1; display: flex; flex-direction: column; justify-content: center;">
              <h2 style="font-size: 16px; line-height: 1.25; color: #fbbf24; font-weight: bold; letter-spacing: 0.5px; margin: 0;">
                Grande Oriente Independente do Brasil
              </h2>
            </div>
            <div style="display: flex; align-items: flex-end; justify-content: space-between; margin-top: auto; padding-top: 4px;">
              <div style="display: flex; align-items: center; gap: 12px;">
                <div style="background: white; padding: 4px; border-radius: 4px;">
                  ${qrCodeDataUrl
                    ? `<img src="${qrCodeDataUrl}" style="width: 50px; height: 50px;" />`
                    : `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #666;">QR</div>`
                  }
                </div>
                <div>
                  <p style="font-size: 7px; line-height: 1.25; color: rgba(255,255,255,0.55); text-transform: uppercase; margin: 0;">Validação</p>
                  <p style="font-size: 9px; line-height: 1.25; color: rgba(255,255,255,0.75); margin: 0;">Escaneie para verificar</p>
                </div>
              </div>
              <div style="text-align: right;">
                <div style="display: inline-block; padding: 4px 10px 7px 10px; border-radius: 4px; background: ${isActive ? '#16a34a' : '#dc2626'}; line-height: 1.2;">
                  <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: ${isActive ? '#86efac' : '#fca5a5'}; vertical-align: middle; margin-right: 6px;"></span>
                  <span style="display: inline-block; vertical-align: middle; font-size: 9px; color: white; text-transform: uppercase; font-weight: 600;">
                    ${isActive ? 'Membro Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      // Render front
      container.innerHTML = frontHTML;
      const frontElement = container.firstElementChild as HTMLElement;
      const canvasFront = await captureCardCanvas(frontElement, 3);

      if (!isFirstPage) {
        pdf.addPage([85.6, 53.98], 'landscape');
      }
      addCardCanvasToPdfPage(pdf, canvasFront, '#0a0a0a');
      isFirstPage = false;

      // Render back
      container.innerHTML = backHTML;
      const backElement = container.firstElementChild as HTMLElement;
      const canvasBack = await captureCardCanvas(backElement, 3);

      pdf.addPage([85.6, 53.98], 'landscape');
      addCardCanvasToPdfPage(pdf, canvasBack, '#0a0a0a');
    }

    const date = new Date().toISOString().split('T')[0];
    pdf.save(`carteirinhas-${date}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}
