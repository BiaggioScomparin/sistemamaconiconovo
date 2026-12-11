import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import { captureCardCanvas, addCardCanvasToPdfPage } from './cardExportUtils';
import { formatCardDate, getDegreeAbbrevEN } from './cardHelpers';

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

export async function generateSogliaBatchCardsPDF(
  members: MemberCardData[],
  logoGoibUrl: string,
  logoSogliaUrl: string,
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
      const lodgeNameOnly = lodge ? lodge.name : '-';
      const orientCityOnly = lodge?.city || '-';
      const lodgeOffice = member.cargo || member.lodge_position || 'Master Mason';
      const validationUrl = `${baseUrl}/validar/${member.id}`;
      const isActive = member.member_status === 'active';

      const qrCodeDataUrl = await generateQRCodeDataURL(validationUrl);

      // Front SOGLIA HTML (480x303 = exact 85.6:53.98 aspect ratio)
      const frontHTML = `
        <div style="box-sizing: border-box; width: 480px; min-height: 303px; border-radius: 12px; overflow: hidden; position: relative; background: linear-gradient(135deg, #0b0f19 0%, #111827 50%, #030712 100%); border: 1px solid rgba(245, 158, 11, 0.4); display: flex; flex-direction: column;">
          <div style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); opacity: 0.15; pointer-events: none;">
            <img src="${logoSogliaUrl}" style="height: 150px; width: 150px; object-fit: contain;" crossorigin="anonymous" />
          </div>
          <div style="box-sizing: border-box; flex: 1; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 16px; color: white; position: relative; z-index: 10; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(245, 158, 11, 0.3); padding-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <img src="${logoGoibUrl}" style="height: 34px; width: 34px; object-fit: contain;" crossorigin="anonymous" />
                <div>
                  <h1 style="font-size: 11.5px; line-height: 1.2; font-weight: bold; letter-spacing: 0.5px; color: #fbbf24; text-transform: uppercase; margin: 0;">G.O.I.B.</h1>
                  <p style="font-size: 8.5px; line-height: 1.2; color: #cbd5e1; margin: 0; font-weight: 500;">Grand Independent Orient of Brazil</p>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; text-align: right;">
                <div>
                  <h1 style="font-size: 11.5px; line-height: 1.2; font-weight: bold; letter-spacing: 0.5px; color: #fbbf24; text-transform: uppercase; margin: 0;">SOGLIA</h1>
                  <p style="font-size: 7.5px; line-height: 1.2; color: #cbd5e1; margin: 0;">Society of Grand Lodges in Alliance</p>
                </div>
                <img src="${logoSogliaUrl}" style="height: 34px; width: 34px; object-fit: contain;" crossorigin="anonymous" />
              </div>
            </div>

            <div style="display: flex; align-items: center; justify-content: center; padding: 3px 0 6px 0; background: rgba(245, 158, 11, 0.1); border-top: 1px solid rgba(245, 158, 11, 0.2); border-bottom: 1px solid rgba(245, 158, 11, 0.2);">
              <span style="font-size: 10.5px; line-height: 1.3; font-weight: bold; letter-spacing: 1.5px; color: #fcd34d; text-transform: uppercase;">
                INTERNATIONAL MASONIC IDENTITY CARD
              </span>
            </div>

            <div style="display: flex; align-items: center; gap: 14px; margin: auto 0;">
              <div style="display: flex; flex-direction: column; align-items: center; flex-shrink: 0;">
                <div style="width: 78px; height: 96px; border-radius: 6px; overflow: hidden; background: #0f172a; border: 2px solid rgba(251, 191, 36, 0.6);">
                  ${member.photo_url
                    ? `<img src="${member.photo_url}" style="width: 100%; height: 100%; object-fit: cover;" crossorigin="anonymous" />`
                    : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: rgba(251, 191, 36, 0.6); font-size: 20px;">?</div>`
                  }
                </div>
                <p style="font-size: 9.5px; line-height: 1.25; font-family: monospace; color: #fbbf24; font-weight: bold; margin: 5px 0 0 0;">CIM: ${member.cim_number || '-'}</p>
              </div>

              <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px;">
                <div>
                  <p style="font-size: 7.5px; line-height: 1.2; text-transform: uppercase; color: #94a3b8; font-weight: 500; margin: 0 0 1px 0;">Full Name</p>
                  <p style="font-size: 12.5px; line-height: 1.25; font-weight: bold; color: white; margin: 0; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 3px; word-break: break-word;">${member.full_name}</p>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                  <div style="min-width: 0;">
                    <p style="font-size: 7.5px; line-height: 1.2; text-transform: uppercase; color: #94a3b8; font-weight: 500; margin: 0 0 1px 0;">Masonic Rank</p>
                    <p style="font-size: 10px; line-height: 1.25; font-weight: 600; color: #fcd34d; margin: 0; word-break: break-word;">${getDegreeAbbrevEN(member.degree)}</p>
                  </div>
                  <div style="min-width: 0;">
                    <p style="font-size: 7.5px; line-height: 1.2; text-transform: uppercase; color: #94a3b8; font-weight: 500; margin: 0 0 1px 0;">Country</p>
                    <p style="font-size: 10px; line-height: 1.25; font-weight: 600; color: #e2e8f0; margin: 0;">Brazil</p>
                  </div>
                </div>
                <div>
                  <p style="font-size: 7.5px; line-height: 1.2; text-transform: uppercase; color: #94a3b8; font-weight: 500; margin: 0 0 1px 0;">Masonic Lodge</p>
                  <p style="font-size: 10px; line-height: 1.25; font-weight: 600; color: #f8fafc; margin: 0; word-break: break-word;">${lodgeNameOnly}</p>
                </div>
                <div>
                  <p style="font-size: 7.5px; line-height: 1.2; text-transform: uppercase; color: #94a3b8; font-weight: 500; margin: 0 0 1px 0;">Orient (City)</p>
                  <p style="font-size: 10px; line-height: 1.25; font-weight: 600; color: #fbbf24; margin: 0; word-break: break-word;">${orientCityOnly}</p>
                </div>
              </div>
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between; font-size: 7.5px; line-height: 1.25; color: #94a3b8; border-top: 1px solid #1e293b; padding-top: 5px;">
              <span>Jurisdiction: <strong>BRA-GOIB-001</strong></span>
              <span style="color: #fbbf24; font-weight: 500;">Valid Worldwide</span>
            </div>
          </div>
        </div>
      `;

      // Back SOGLIA HTML (480x303)
      const backHTML = `
        <div style="box-sizing: border-box; width: 480px; min-height: 303px; border-radius: 12px; overflow: hidden; position: relative; background: linear-gradient(135deg, #0b0f19 0%, #111827 50%, #030712 100%); border: 1px solid rgba(245, 158, 11, 0.4); display: flex; flex-direction: column;">
          <div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); opacity: 0.1; pointer-events: none;">
            <img src="${logoSogliaUrl}" style="height: 170px; width: 170px; object-fit: contain;" crossorigin="anonymous" />
          </div>
          <div style="box-sizing: border-box; flex: 1; display: flex; flex-direction: column; justify-content: space-between; padding: 14px 16px; color: white; position: relative; z-index: 10; gap: 8px;">
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid #1e293b; border-radius: 4px; padding: 5px 7px;">
                <p style="font-size: 7.5px; line-height: 1.2; color: #94a3b8; text-transform: uppercase; font-weight: 500; margin: 0;">Initiation Date</p>
                <p style="font-size: 10.5px; line-height: 1.25; font-weight: bold; color: white; margin: 3px 0 0 0;">${formatCardDate(member.initiation_date)}</p>
              </div>
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid #1e293b; border-radius: 4px; padding: 5px 7px;">
                <p style="font-size: 7.5px; line-height: 1.2; color: #94a3b8; text-transform: uppercase; font-weight: 500; margin: 0;">Date of Birth</p>
                <p style="font-size: 10.5px; line-height: 1.25; font-weight: bold; color: white; margin: 3px 0 0 0;">${formatCardDate(member.birth_date)}</p>
              </div>
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid #1e293b; border-radius: 4px; padding: 5px 7px;">
                <p style="font-size: 7.5px; line-height: 1.2; color: #94a3b8; text-transform: uppercase; font-weight: 500; margin: 0;">Status</p>
                <p style="font-size: 10px; line-height: 1.25; font-weight: bold; color: ${isActive ? '#4ade80' : '#f87171'}; margin: 3px 0 0 0;">${isActive ? 'Active Member' : 'Inactive'}</p>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid #1e293b; border-radius: 4px; padding: 6px 8px; min-width: 0;">
                <p style="font-size: 7.5px; line-height: 1.2; color: #94a3b8; text-transform: uppercase; font-weight: 500; margin: 0;">Lodge Office / Position</p>
                <p style="font-size: 10.5px; line-height: 1.25; font-weight: 600; color: #fcd34d; margin: 3px 0 0 0; word-break: break-word;">${lodgeOffice}</p>
              </div>
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid #1e293b; border-radius: 4px; padding: 6px 8px; min-width: 0;">
                <p style="font-size: 7.5px; line-height: 1.2; color: #94a3b8; text-transform: uppercase; font-weight: 500; margin: 0;">Grand Orient</p>
                <p style="font-size: 10.5px; line-height: 1.25; font-weight: 600; color: #e2e8f0; margin: 3px 0 0 0;">G.O.I.B. (Brazil)</p>
              </div>
            </div>

            <div style="background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.2); border-radius: 4px; padding: 7px 8px;">
              <p style="font-size: 8px; color: #cbd5e1; line-height: 1.35; font-style: italic; margin: 0;">
                "The holder of this international card is recognized as a regular Master Mason in good standing under the jurisdiction of the Grand Independent Orient of Brazil (G.O.I.B.), an allied member of SOGLIA."
              </p>
            </div>

            <div style="display: flex; align-items: flex-end; justify-content: space-between; border-top: 1px solid #1e293b; padding-top: 7px; margin-top: auto;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="background: white; padding: 3px; border-radius: 4px;">
                  ${qrCodeDataUrl
                    ? `<img src="${qrCodeDataUrl}" style="width: 46px; height: 46px;" />`
                    : `<div style="width: 46px; height: 46px; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #666;">QR</div>`
                  }
                </div>
                <div>
                  <p style="font-size: 7.5px; line-height: 1.25; color: #94a3b8; text-transform: uppercase; font-weight: 600; margin: 0;">Digital Verification</p>
                  <p style="font-size: 8.5px; line-height: 1.25; color: #fbbf24; font-family: monospace; margin: 0;">Scan QR to verify credential</p>
                </div>
              </div>
              <div style="text-align: right; display: flex; align-items: center; gap: 8px;">
                <div>
                  <p style="font-size: 7.5px; line-height: 1.25; color: #94a3b8; margin: 0;">Confederation Seal</p>
                  <p style="font-size: 9.5px; line-height: 1.25; font-weight: bold; color: #fbbf24; text-transform: uppercase; letter-spacing: 1px; margin: 0;">SOGLIA INTERNATIONAL</p>
                </div>
                <img src="${logoSogliaUrl}" style="height: 26px; width: 26px; object-fit: contain;" crossorigin="anonymous" />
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
      addCardCanvasToPdfPage(pdf, canvasFront, '#0b0f19');
      isFirstPage = false;

      // Render back
      container.innerHTML = backHTML;
      const backElement = container.firstElementChild as HTMLElement;
      const canvasBack = await captureCardCanvas(backElement, 3);

      pdf.addPage([85.6, 53.98], 'landscape');
      addCardCanvasToPdfPage(pdf, canvasBack, '#0b0f19');
    }

    const date = new Date().toISOString().split('T')[0];
    pdf.save(`soglia-carteirinhas-${date}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}
