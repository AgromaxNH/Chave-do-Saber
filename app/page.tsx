"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import trainingsData from "./data/trainings.json";
import cnhiCatalogData from "./data/cnhi-catalog.json";

const PORTAL_VERSION = "1.0.1";
import {
  CNHI_TOTALS_BY_SPRINT,
  completedTotalsForSprint,
  PRACTICAL_TOTALS_BY_SPRINT,
  TOTAL_CNHI_TRAININGS,
  TOTAL_PRACTICAL_TRAININGS,
  TOTAL_TRAININGS,
  trainingTotalsForSprint,
} from "./progress-rules";

type Training = {
  sprint: number;
  name: string;
  code: string;
  type: string;
};

type PendingScheduleItem = {
  professionalId: string;
  professional: string;
  unit: string;
  sprint: number;
  code: string;
  training: string;
  type: "CNHi" | "Prático";
  completed: boolean;
  plannedDate: string | null;
  scheduleId?: string;
  updatedBy?: string;
  updatedAt?: string;
};

type ScheduleHistoryItem = {
  id: string;
  professional_id: string;
  training_code: string;
  previous_date: string | null;
  new_date: string;
  changed_by: string;
  action: string;
  changed_at: string;
};

const originalTrainings = trainingsData as Training[];
const cnhiCatalog = cnhiCatalogData as Training[];
const practicalTrainings = originalTrainings.filter((training) => training.type === "Prático");
const partnerTrainings = originalTrainings
  .filter((training) => training.sprint === 3 && /^A03WEB\d+$/.test(training.code))
  .map((training) => ({ ...training, type: "Parceiro" }));
const trainings = [...cnhiCatalog, ...practicalTrainings, ...partnerTrainings];
const trainingCatalog = [...cnhiCatalog, ...practicalTrainings, ...partnerTrainings];
const sprintMeta = [
  { id: 1, label: "Fundamentos" },
  { id: 2, label: "Diagnóstico" },
  { id: 3, label: "Campo" },
  { id: 4, label: "Execução" },
  { id: 5, label: "Especialização" },
  { id: 6, label: "Alta tecnologia" },
];

const behavioralTrainings: Training[] = [
  { sprint: 1, code: "COMP-S1", name: "Proatividade e vontade de aprender", type: "Comportamental" },
  { sprint: 2, code: "COMP-S2", name: "Gestão de tempo e organização pessoal", type: "Comportamental" },
  { sprint: 3, code: "COMP-S3", name: "Comunicação e relacionamento interpessoal", type: "Comportamental" },
  { sprint: 4, code: "COMP-S4", name: "Atitude de segurança e cultura de prevenção", type: "Comportamental" },
  { sprint: 5, code: "COMP-S5", name: "Cuidado com o cliente", type: "Comportamental" },
  { sprint: 6, code: "COMP-S6", name: "Responsabilidade no ambiente de trabalho", type: "Comportamental" },
];

const validHouseCodes = new Set(["ANA", "PGM", "STM", "TAI"]);

const importedPeople = [
  { name: "João Vitor Serrão Ramos", house: "ANA", unit: "Ananindeua", sprint: 3, progress: 62, status: "Em andamento" },
  { name: "Matheus Felipe da Costa de Paiva (Desligado)", house: "ANA", unit: "Ananindeua", sprint: 1, progress: 0, status: "Desligado" },
  { name: "Matheus Nascimento Monteiro", house: "ANA", unit: "Ananindeua", sprint: 1, progress: 0, status: "Não iniciado" },
  { name: "Roberth Henrique Baia Farias", house: "ANA", unit: "Ananindeua", sprint: 3, progress: 65, status: "Em andamento" },
  { name: "Jardel Oliveira Lima", house: "ANA", unit: "Ananindeua", sprint: 3, progress: 64, status: "Em andamento" },
  { name: "Kauã Jander Costa Alves", house: "PGM", unit: "Paragominas", sprint: 2, progress: 36, status: "Em andamento" },
  { name: "Francisco da Conceição Santos", house: "PGM", unit: "Paragominas", sprint: 1, progress: 27, status: "Em andamento" },
  { name: "Wesllyn Paulo Marques Ribeiro", house: "PGM", unit: "Paragominas", sprint: 1, progress: 25, status: "Em andamento" },
  { name: "Jonas dos Santos Monteiro", house: "PGM", unit: "Paragominas", sprint: 1, progress: 25, status: "Em andamento" },
  { name: "Douglas Henrique dos Santos", house: "STM", unit: "Santarém", sprint: 2, progress: 47, status: "Atenção" },
  { name: "Eduardo Pablo da Conceição Sousa", house: "STM", unit: "Santarém", sprint: 2, progress: 61, status: "Em andamento" },
  { name: "Vitor Daniel Mesquita da Silveira", house: "STM", unit: "Santarém", sprint: 1, progress: 0, status: "Não iniciado" },
  { name: "Willelis Gama Oliveira (Benefício)", house: "STM", unit: "Santarém", sprint: 1, progress: 0, status: "Benefício" },
  { name: "Danilo Souza Soares", house: "TAI", unit: "Tailândia", sprint: 4, progress: 68, status: "Em andamento" },
  { name: "Fernando Sousa de Almeida", house: "TAI", unit: "Tailândia", sprint: 4, progress: 68, status: "Em andamento" },
  { name: "Leonardo Pire Martinez", house: "STM", unit: "Santarém", sprint: 4, progress: 68, status: "Em andamento" },
  { name: "Leocarlos Silva Conceição", house: "TAI", unit: "Tailândia", sprint: 4, progress: 68, status: "Em andamento" },
  { name: "Gabryel de Jesus Parente", house: "STM", unit: "Santarém", sprint: 2, progress: 32, status: "Em andamento" },
  { name: "Marcelo Vaz Gomes", house: "STM", unit: "Santarém", sprint: 1, progress: 26, status: "Em andamento" },
];

// Registros sem a nomenclatura oficial da casa nunca entram no portal.
const people = importedPeople.filter((person) => validHouseCodes.has(person.house.trim()));

function LogoMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brand--compact" : ""}`}>
      <img src="/assets/chave-do-saber.jpg" alt="Programa Chave do Saber" />
      {!compact && <span>Portal de desenvolvimento técnico</span>}
    </div>
  );
}

type HouseAccess = "ANA" | "PGM" | "STM" | "TAI";
type AccessRole = "admin" | "supervisor" | "rh" | HouseAccess | `viewer-${HouseAccess}`;

function Login({ onLogin }: { onLogin: (role: AccessRole) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();

    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "E-mail ou senha incorretos.");
        return;
      }

      const user = data.user;

      if (user.role === "Administrador Geral") {
        onLogin("admin");
        return;
      }

      if (user.role === "Supervisor") {
        if (user.house) {
          onLogin(user.house as AccessRole);
        } else {
          onLogin("supervisor");
        }

        return;
      }

      if (user.role === "Assistente de RH") {
        onLogin("rh");
        return;
      }

      if (user.role === "Visualizador" && user.house) {
        onLogin(`viewer-${user.house}` as AccessRole);
        return;
      }

      setError("Perfil sem permissão de acesso.");
    } catch {
      setError("Não foi possível conectar ao servidor.");
    }
  }

  return (
    <main className="login-shell">
      <section className="login-story">
        <div className="story-glow" />
        <LogoMark />
        <div className="story-copy">
          <p className="eyebrow">Agromax New Holland</p>
          <h1>Conhecimento que move pessoas e resultados.</h1>
          <p>
            Acompanhe a formação técnica, visualize a evolução das equipes e
            transforme cada sprint em desenvolvimento mensurável.
          </p>
          <div className="story-stats">
            <div><strong>6</strong><span>sprints de formação</span></div>
            <div><strong>213</strong><span>entregas obrigatórias</span></div>
            <div><strong>4</strong><span>unidades acompanhadas</span></div>
          </div>
        </div>
        <p className="story-footer">Programa Chave do Saber · Trilha Técnica de Formação</p>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <img className="partner-logo" src="/assets/agromax-new-holland.png" alt="Agromax New Holland" />
          <div className="login-title">
            <span className="welcome-icon">↗</span>
            <div>
              <p>Bem-vindo ao portal</p>
              <h2>Acesse sua conta</h2>
            </div>
          </div>
          <form onSubmit={submit}>
            <label>
              E-mail corporativo
              <div className="input-wrap"><span>✉</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            </label>
            <label>
              Senha
              <div className="input-wrap"><span>●</span><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Mostrar senha">{showPassword ? "◉" : "◎"}</button></div>
            </label>
            <div className="form-row">
              <label className="remember"><input type="checkbox" defaultChecked /> Manter conectado</label>
              <button type="button" className="text-button" onClick={() => setError("A recuperação de senha será conectada na etapa de usuários.")}>Esqueci minha senha</button>
            </div>
            {error && <p className="form-note">{error}</p>}
            <button className="primary-button" type="submit">Entrar no portal <span>→</span></button>
          </form>
          <div className="demo-note"><span>i</span><p><strong>Acessos por unidade</strong>Cada casa possui login próprio e visualiza somente seus profissionais.</p></div>
          <p className="security">🔒 Ambiente de acesso restrito aos colaboradores Agromax.</p>
        </div>
      </section>
    </main>
  );
}

type ManagedProfessional = (typeof people)[number] & {
  id: string;
  active: boolean;
  position?: string;
  sprintProgress?: Record<string, number>;
};
type PortalUser = { id: string; name: string; email: string; role: string; house: string | null; active: boolean };
type ProfileProgress = { training_code: string; sprint: number; status: string; completed_at: string | null; source?: string; updated_at: string };
type EvaluationProgress = { sprint: number; evaluation_type: string; status: string; updated_at: string; filename?: string | null; size_bytes?: number | null; uploaded_by?: string | null; uploaded_at?: string | null; replacement_status?: "PENDING" | "APPROVED" | "COMPLETED" | null; replacement_requested_by?: string | null; replacement_requested_at?: string | null; replacement_approved_by?: string | null; replacement_approved_at?: string | null };
type PracticalValidation = { training_code: string; sprint: number; evidence_type: string; os_number: string | null; justification: string | null; status: string; validated_by: string; validated_at: string };
type SprintHistoryEntry = {
  id: string; previous_sprint: number; new_sprint: number; advanced_by: string; advanced_at: string;
  snapshot: {
    sprint: number; capturedAt: string;
    trainings: { training_code: string; completed_at: string | null; source: string }[];
    evaluations: { evaluation_type: string; status: string }[];
    practicalValidations: { training_code: string; evidence_type: string; os_number?: string | null; justification?: string | null }[];
    totals: { trainingsCompleted: number; evaluationsCompleted: number; practicalValidations: number };
    source?: string; preservedFromSourcePortal?: boolean;
  };
};
type ProfessionalProfile = { professional: ManagedProfessional; progress: ProfileProgress[]; evaluations: EvaluationProgress[]; practicalValidations: PracticalValidation[]; sprintHistory?: SprintHistoryEntry[] };
type AcademyRow = { professionalId: string; professionalName: string; trainingCode: string; trainingName: string; sprint: number; status: string; completedAt: string | null; changeType?: "inserted" | "updated" | "unchanged"; previousStatus?: string | null; previousCompletedAt?: string | null };
type AcademyPreview = { filename: string; sheetName: string; peopleFound: number; matchedPeople: number; records: number; changedRows: number; insertedRows: number; updatedRows: number; unchangedRows: number; errorRows: number; approvedRows: number; unmatched: string[] };
type ImportChangeDetail = { changeType: "inserted" | "updated"; professionalName: string; trainingCode: string; trainingName: string; sprint: number; previousStatus?: string | null; previousCompletedAt?: string | null; newStatus: string; newCompletedAt?: string | null };
type ImportDocumentDetail = { changeType: "inserted" | "updated"; professionalName: string; sprint: number; evaluationType: string; filename?: string | null };
type ImportSprintChange = { professionalName: string; previousSprint: number; newSprint: number };
type ImportHistory = { id: string; filename: string; imported_by: string; total_rows: number; matched_rows: number; unmatched_rows: number; inserted_rows?: number; updated_rows?: number; unchanged_rows?: number; error_rows?: number; status: string; created_at: string; details?: ImportChangeDetail[]; document_details?: ImportDocumentDetail[]; sprint_changes?: ImportSprintChange[]; unmatched_names?: string[] };
type OnboardingItem = { id: string; name: string; house: string; unit: string; active: boolean; created_at: string; tna_status: string; term_status: string; updated_by?: string; updated_at?: string };
type AssessmentRecord = {
  professional_id: string; professional_name: string; house: string; unit: string; sprint: number;
  tna_score: number | null; technical_score: number | null; behavioral_score: number | null; practical_score: number | null;
  updated_by?: string; updated_at?: string;
};
type AssessmentHistory = {
  id: string; professional_id: string; sprint: number; field_name: string; previous_value: string | null;
  new_value: string | null; changed_by: string; changed_at: string;
};
type SprintAdvancement = { id: string; professional_id: string; professional_name: string; unit: string; previous_sprint: number; new_sprint: number; advanced_by: string; advanced_at: string };
type PortalNotification = { id: string; title: string; message: string; target_module: string; professional_id?: string | null; actor: string; created_at: string; is_read: number };

type ReportKind = "progress" | "pending" | "schedule" | "adherence" | "documents" | "complete";
type ReportRow = Record<string, string | number>;

const reportDefinitions: { id: ReportKind; number: string; title: string; description: string }[] = [
  { id: "progress", number: "01", title: "Progresso dos profissionais", description: "Sprint atual, percentual acumulado, unidade e situação." },
  { id: "pending", number: "02", title: "Treinamentos pendentes", description: "Pendências CNHi e práticas, separadas por profissional e Sprint." },
  { id: "schedule", number: "03", title: "Cronograma mensal", description: "Atividades previstas, concluídas, no prazo e atrasadas no mês." },
  { id: "adherence", number: "04", title: "Aderência mensal", description: "Percentual realizado por profissional e por unidade." },
  { id: "documents", number: "05", title: "Documentos", description: "Avaliações entregues e pendentes no Sprint atual." },
  { id: "complete", number: "06", title: "Relatório completo", description: "Visão consolidada do programa, pronta para acompanhamento gerencial." },
];

const directorateReportProfiles: Record<string, {
  shortName: string;
  entryDate: string;
  position: string;
  photo: string;
  note: string;
}> = {
  "João Vitor Serrão Ramos": { shortName: "JOÃO VITOR", entryDate: "08/09/2025", position: "AUXILIAR MECÂNICO", photo: "joao-vitor.png", note: "Profissional foi reprovado e aguarda disponibilidade de turma pela fábrica." },
  "Jardel Oliveira Lima": { shortName: "JARDEL LIMA", entryDate: "08/09/2025", position: "AUXILIAR PRODUTIVO", photo: "jardel-lima.png", note: "Profissional aguardando cronograma para seguir." },
  "Roberth Henrique Baia Farias": { shortName: "ROBERTH FARIAS", entryDate: "08/09/2025", position: "AUXILIAR PRODUTIVO", photo: "roberth-farias.png", note: "Profissional aguardando cronograma para seguir." },
  "Gabryel de Jesus Parente": { shortName: "GABRYEL PARENTE", entryDate: "23/03/2026", position: "AUXILIAR MECÂNICO", photo: "gabryel-parente.png", note: "Profissional ingressou recentemente no Sprint 2." },
  "Marcelo Vaz Gomes": { shortName: "MARCELO VAZ", entryDate: "14/04/2026", position: "AUXILIAR MECÂNICO", photo: "marcelo-vaz.png", note: "Aguardando a entrega de 1:1 para conclusão do Sprint 1." },
  "Eduardo Pablo da Conceição Sousa": { shortName: "EDUARDO PABLO", entryDate: "08/09/2025", position: "AUXILIAR MECÂNICO", photo: "eduardo-pablo.png", note: "Profissional aguardando cronograma para seguir." },
  "Leonardo Pire Martinez": { shortName: "LEONARDO PIRE", entryDate: "08/09/2025", position: "AUXILIAR PRODUTIVO", photo: "leonardo-pire.png", note: "Profissional seguindo o cronograma do Sprint atual." },
  "Leocarlos Silva Conceição": { shortName: "LEOCARLOS SILVA", entryDate: "08/09/2025", position: "AUXILIAR MECÂNICO", photo: "leocarlos-silva.png", note: "Profissional seguindo o cronograma do Sprint atual." },
  "Danilo Souza Soares": { shortName: "DANILO SOUZA", entryDate: "08/09/2025", position: "AUXILIAR MECÂNICO", photo: "danilo-souza.png", note: "Profissional seguindo o cronograma do Sprint atual." },
  "Fernando Sousa de Almeida": { shortName: "FERNANDO ALMEIDA", entryDate: "08/09/2025", position: "TÉCNICO MECÂNICO C1", photo: "fernando-almeida.png", note: "Profissional seguindo o cronograma do Sprint atual." },
  "Kauã Jander Costa Alves": { shortName: "KAUÃ JANDER", entryDate: "20/11/2025", position: "AUXILIAR PRODUTIVO", photo: "kaua-jander.png", note: "Profissional seguindo o cronograma do Sprint atual." },
  "Francisco da Conceição Santos": { shortName: "FRANCISCO SANTOS", entryDate: "09/03/2026", position: "AUXILIAR MECÂNICO", photo: "francisco-santos.png", note: "Aguardando a entrega de 1:1 para conclusão do Sprint 1." },
  "Wesllyn Paulo Marques Ribeiro": { shortName: "WESLLYN RIBEIRO", entryDate: "13/04/2026", position: "AUXILIAR MECÂNICO", photo: "wesllyn-ribeiro.png", note: "Aguardando a entrega de Avaliações/Evidências para conclusão do Sprint 1." },
  "Jonas dos Santos Monteiro": { shortName: "JONAS MONTEIRO", entryDate: "13/04/2026", position: "AUXILIAR MECÂNICO", photo: "jonas-monteiro.png", note: "Aguardando a entrega de Avaliações/Evidências para conclusão do Sprint 1." },
};

const reportUnitNames: Record<string, string> = {
  ANA: "ANANINDEUA",
  STM: "SANTARÉM",
  TAI: "TAILÂNDIA",
  PGM: "PARAGOMINAS",
};

function AdminBiweeklyReport({ professionals }: { professionals: ManagedProfessional[] }) {
  const [unit, setUnit] = useState("ALL");
  const [professionalId, setProfessionalId] = useState("ALL");
  const [referenceDate, setReferenceDate] = useState(new Date().toISOString().slice(0, 10));
  const [generated, setGenerated] = useState(false);
  const activePeople = useMemo(() => professionals.filter((person) =>
    person.active && (unit === "ALL" || person.house === unit)
  ), [professionals, unit]);
  const selectedPeople = professionalId === "ALL"
    ? activePeople
    : activePeople.filter((person) => person.id === professionalId);
  const primary = selectedPeople[0];

  const stats = (person: ManagedProfessional) => {
    const realized = Number(person.progress || 0);
    const projected = Math.min(100, Math.max(7, Math.round((person.sprint / 6) * 100)));
    const deviation = realized - projected;
    return {
      realized, projected, deviation,
      situation: deviation > 3 ? "Adiantado" : deviation < -3 ? "Atrasado" : "Dentro do esperado",
    };
  };

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const rows = selectedPeople.map((person) => {
      const item = stats(person);
      return { Profissional: person.name, Unidade: person.unit, "Sprint atual": person.sprint, Projetado: item.projected, Realizado: item.realized, "Desvio (p.p.)": item.deviation, Situação: item.situation };
    });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "Report Quinzenal");
    XLSX.writeFile(workbook, `Report_Quinzenal_Chave_do_Saber_${referenceDate}.xlsx`);
  }

  async function exportPowerPoint() {
    const PptxGenJS = (await import("pptxgenjs")).default;
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_WIDE";
    pptx.author = "Agromax New Holland";
    pptx.subject = "Avanço Chave do Saber";
    pptx.title = "Report Diretoria — Programa Chave do Saber";
    pptx.company = "Agromax New Holland";
    pptx.lang = "pt-BR";
    pptx.theme = {
      headFontFace: "Arial",
      bodyFontFace: "Arial",
      lang: "pt-BR",
    };

    const assetData = new Map<string, string>();
    const loadAsset = async (file: string) => {
      if (assetData.has(file)) return assetData.get(file)!;
      const response = await fetch(`/assets/report-diretoria/${file}`);
      if (!response.ok) throw new Error(`Não foi possível carregar ${file}`);
      const blob = await response.blob();
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      assetData.set(file, data);
      return data;
    };

    const agromaxLogo = await loadAsset("agromax-new-holland.png");
    const chaveLogo = await loadAsset("chave-do-saber.jpeg");
    const tractor = await loadAsset("tractor.jpg");
    const referenceLabel = new Date(`${referenceDate}T12:00:00`).toLocaleDateString("pt-BR");
    const projectedCurve = [10, 19, 29, 35, 40, 46, 51, 56, 61, 66, 71, 76, 81, 86, 92];
    const monthLabels = (entryDate: string) => {
      const [day, month, year] = entryDate.split("/").map(Number);
      const start = new Date(year, month - 1, day);
      return Array.from({ length: 15 }, (_, index) =>
        new Date(start.getFullYear(), start.getMonth() + index, 1)
          .toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase()
      );
    };
    const realizedCurve = (person: ManagedProfessional, entryDate: string) => {
      const [day, month, year] = entryDate.split("/").map(Number);
      const start = new Date(year, month - 1, day);
      const end = new Date(`${referenceDate}T12:00:00`);
      const elapsed = Math.max(1, Math.min(15,
        (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1
      ));
      return Array.from({ length: 15 }, (_, index) =>
        index < elapsed ? Math.round((Number(person.progress || 0) * (index + 1)) / elapsed) : null
      );
    };
    const addFooter = (slide: ReturnType<typeof pptx.addSlide>) => {
      slide.addImage({ data: agromaxLogo, x: 10.55, y: 7.16, w: 2.42, h: .25 });
    };
    const addHeader = (slide: ReturnType<typeof pptx.addSlide>, unitName: string) => {
      slide.addText("1. Status do Programa", { x: .38, y: .22, w: 5.8, h: .42, fontFace: "Arial", fontSize: 23, color: "173F7A", breakLine: false });
      slide.addText(unitName, { x: .4, y: .66, w: 4.5, h: .22, fontFace: "Arial", fontSize: 8, color: "173F7A", bold: true });
      slide.addImage({ data: chaveLogo, x: 11.86, y: .12, w: 1.14, h: .52 });
    };

    const cover = pptx.addSlide();
    cover.background = { color: "FFFFFF" };
    cover.addText("Avanço Chave\ndo Saber", { x: .42, y: .72, w: 5.85, h: 1.35, color: "0B3D91", fontSize: 30, bold: true, align: "center", valign: "mid", margin: 0 });
    cover.addImage({ data: chaveLogo, x: 1.65, y: 2.25, w: 3.42, h: 1.44 });
    cover.addText("Gerência Corporativa de SGQ", { x: .72, y: 4.13, w: 5.2, h: .3, fontSize: 14, color: "1D3C73", align: "center" });
    cover.addText(`Report Diretoria · Referência ${referenceLabel}`, { x: .72, y: 4.55, w: 5.2, h: .28, fontSize: 9.5, color: "59708F", align: "center" });
    cover.addImage({ data: agromaxLogo, x: .92, y: 6.88, w: 4.6, h: .47 });
    cover.addImage({ data: tractor, x: 6.52, y: 0, w: 6.81, h: 7.5 });

    const identity = pptx.addSlide();
    identity.background = { color: "FFFFFF" };
    identity.addText("NOSSA IDENTIDADE", { x: .42, y: .35, w: 5.5, h: .45, fontSize: 27, color: "173F7A" });
    const identityItems = [
      ["Negócio", "Soluções para o agronegócio."],
      ["Propósito", "Cuidar das pessoas que trabalham no campo, produzindo com responsabilidade, para alimentar o mundo."],
      ["Missão", "Oferecer soluções inovadoras e eficientes, compartilhando nossas experiências e respeitando a sociedade e o meio ambiente."],
      ["Visão", "Ser referência no agronegócio nacional em excelência técnica, qualidade, agilidade e inovação, por meio do desenvolvimento contínuo de pessoas."],
      ["Princípios e Valores", "Ética; Valorização das Pessoas; Atitude Inovadora; Cuidado com o Cliente; Resultados Sustentáveis."],
    ];
    identityItems.forEach(([title, body], index) => {
      const positions = [[.45, 1.13, 5.35], [6.92, 1.13, 5.75], [.45, 3.18, 3.55], [4.45, 3.18, 3.65], [8.55, 3.18, 4.1]][index];
      identity.addShape(pptx.ShapeType.line, { x: positions[0], y: positions[1] - .2, w: positions[2], h: 0, line: { color: "008ED6", width: 2.3 } });
      identity.addText(title, { x: positions[0], y: positions[1], w: positions[2], h: .25, fontSize: 12, bold: true, color: "173F7A", margin: 0 });
      identity.addText(body, { x: positions[0], y: positions[1] + .36, w: positions[2], h: index < 2 ? 1.1 : 1.55, fontSize: 10.5, color: "29476D", breakLine: false, valign: "top", margin: 0 });
    });
    addFooter(identity);

    const grouped = Object.entries(
      selectedPeople.reduce<Record<string, ManagedProfessional[]>>((result, person) => {
        (result[person.house] ||= []).push(person);
        return result;
      }, {})
    ).sort(([a], [b]) => ["ANA", "STM", "TAI", "PGM"].indexOf(a) - ["ANA", "STM", "TAI", "PGM"].indexOf(b));

    for (const [house, unitPeople] of grouped) {
      if (professionalId === "ALL") {
        const summary = pptx.addSlide();
        summary.background = { color: "FFFFFF" };
        const unitName = reportUnitNames[house] || unitPeople[0]?.unit.toUpperCase() || house;
        const average = Math.round(unitPeople.reduce((sum, person) => sum + Number(person.progress || 0), 0) / Math.max(1, unitPeople.length));
        addHeader(summary, `${unitName} – APROVEITAMENTO DE ${average}% (Últimos 3 meses)`);
        const labels = unitPeople.map((person) => directorateReportProfiles[person.name]?.shortName || person.name);
        summary.addChart(pptx.ChartType.line, sprintMeta.slice(0, 6).map((sprint, index) => ({
          name: `SPRINT ${sprint.id}`,
          labels,
          values: unitPeople.map((person) => Math.max(0, Math.min(Number(person.progress || 0), Math.round((index + 1) * Number(person.progress || 0) / Math.max(1, person.sprint))))),
        })), {
          x: 1.4, y: 1.15, w: 10.6, h: 3.0,
          catAxisLabelFontSize: 8, valAxisLabelFontSize: 8, showLegend: true, legendFontSize: 7,
          showTitle: true, title: `AVANÇO POR SPRINT - ${house}`, titleFontSize: 10,
          showValue: true, showCatName: false, showSerName: false,
          valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20,
          chartColors: ["4472C4", "ED7D31", "A5A5A5", "FFC000", "5B9BD5", "70AD47"],
          showCatNameInDataLabel: false, showPercent: false,
          showBorder: false, showGridLines: false,
        });
        const count = unitPeople.length;
        const photoWidth = count <= 3 ? 1.18 : .9;
        const gap = count <= 3 ? 2.7 : 2.35;
        const startX = count <= 3 ? 3.15 : 1.95;
        for (let index = 0; index < count; index += 1) {
          const person = unitPeople[index];
          const profile = directorateReportProfiles[person.name];
          if (!profile) continue;
          const photo = await loadAsset(profile.photo);
          const x = startX + index * gap;
          summary.addImage({ data: photo, x, y: 4.45, w: photoWidth, h: 1.62 });
          summary.addText(profile.shortName, { x: x - .38, y: 6.12, w: photoWidth + .76, h: .2, fontSize: 7.2, bold: true, color: "173F7A", align: "center", margin: 0 });
          summary.addText(`ENTRADA DO PROGRAMA\n${profile.entryDate}\nCARGO ATUAL:\n${profile.position}`, { x: x - .45, y: 6.33, w: photoWidth + .9, h: .68, fontSize: 5.6, color: "324963", align: "center", margin: 0, breakLine: false });
        }
        addFooter(summary);
      }

      for (const person of unitPeople) {
        const profile = directorateReportProfiles[person.name];
        if (!profile) continue;
        const item = stats(person);
        const slide = pptx.addSlide();
        slide.background = { color: "FFFFFF" };
        addHeader(slide, reportUnitNames[house] || person.unit.toUpperCase());
        const photo = await loadAsset(profile.photo);
        slide.addImage({ data: photo, x: .62, y: 1.1, w: 2.22, h: 3.72 });
        slide.addShape(pptx.ShapeType.rect, { x: .5, y: 4.84, w: 2.63, h: .34, fill: { color: "477DB8" }, line: { color: "477DB8" } });
        slide.addText(profile.shortName, { x: .42, y: .96, w: 2.9, h: .24, fontSize: 9.5, bold: true, color: "173F7A", align: "center", margin: 0 });
        slide.addText(`ENTRADA DO PROGRAMA\n${profile.entryDate}\nCARGO ATUAL:\n${profile.position}`, { x: .56, y: 2.12, w: 2.5, h: 1.15, fontSize: 8, color: "233D61", align: "center", margin: 0, breakLine: false });
        slide.addText("ATUAL", { x: .83, y: 3.52, w: 1.8, h: .25, fontSize: 11, color: "173F7A", align: "center", bold: true });
        slide.addShape(pptx.ShapeType.roundRect, { x: .92, y: 3.83, w: 1.62, h: .63, rectRadius: .04, fill: { color: "0A2E69" }, line: { color: "F3C318", width: 1.4 } });
        slide.addText(`SPRINT ${person.sprint}`, { x: 1.02, y: 4.0, w: 1.42, h: .28, fontSize: 16, bold: true, color: "FFFFFF", align: "center", margin: 0 });

        const labels = monthLabels(profile.entryDate);
        const realized = realizedCurve(person, profile.entryDate);
        slide.addChart(pptx.ChartType.line, [
          { name: "PROJETADO", labels, values: projectedCurve },
          { name: "ALCANÇADO", labels, values: realized },
        ], {
          x: 3.85, y: 1.15, w: 8.2, h: 4.75,
          catAxisLabelFontSize: 7, valAxisLabelFontSize: 7,
          showLegend: true, legendPos: "b", legendFontSize: 8,
          showValue: true, showTitle: false, showBorder: true,
          valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 10,
          chartColors: ["4472C4", "FFC000"],
          showCatName: false, showSerName: false, showPercent: false,
          showGridLines: true,
          lineSize: 2,
        });
        const segmentWidth = 8.2 / 6;
        sprintMeta.forEach((sprint, index) => {
          slide.addShape(pptx.ShapeType.rect, { x: 3.85 + index * segmentWidth, y: .94, w: segmentWidth - .04, h: .13, fill: { color: index < person.sprint ? "000000" : "D9D9D9" }, line: { color: "FFFFFF", transparency: 100 } });
          slide.addText(`SPRINT ${sprint.id}`, { x: 3.85 + index * segmentWidth, y: .72, w: segmentWidth, h: .16, fontSize: 6, color: "173F7A", align: "center", margin: 0 });
        });
        slide.addText(`PROJETADO ${item.projected}%  |  REALIZADO ${item.realized}%  |  DESVIO ${item.deviation > 0 ? "+" : ""}${item.deviation} p.p.`, { x: 4.04, y: 6.06, w: 7.8, h: .25, fontSize: 9, bold: true, color: item.deviation < -3 ? "C0392B" : item.deviation > 3 ? "218838" : "173F7A", align: "center", margin: 0 });
        slide.addText(`Obs: ${profile.note}`, { x: .48, y: 6.88, w: 10.1, h: .28, fontSize: 8.5, color: "173F7A", margin: 0 });
        addFooter(slide);
      }
    }

    const closing = pptx.addSlide();
    closing.background = { color: "406A9C" };
    closing.addText("OBRIGADO!", { x: 0, y: 3.28, w: 13.33, h: .55, fontSize: 28, color: "FFFFFF", bold: true, align: "center", margin: 0 });

    await pptx.writeFile({ fileName: `Report_Diretoria_Chave_do_Saber_${referenceDate}.pptx` });
  }

  const primaryStats = primary ? stats(primary) : null;
  return (
    <>
      <div className="page-heading report-heading">
        <div><p className="eyebrow">Acompanhamento executivo</p><h1>Report Quinzenal</h1><p>Avanço acumulado por profissional em relação ao tempo previsto.</p></div>
        <span className="database-badge">Exclusivo · Administrador Geral</span>
      </div>
      <section className="panel biweekly-admin">
        <div className="biweekly-admin-head"><div><h2>Gerar novo report</h2><p>Selecione o escopo e confira a prévia antes de exportar.</p></div><span>Ciclo de 15 meses</span></div>
        <div className="biweekly-admin-filters">
          <label>Unidade<select value={unit} onChange={(event) => { setUnit(event.target.value); setProfessionalId("ALL"); setGenerated(false); }}><option value="ALL">Todas as casas</option><option value="ANA">Ananindeua</option><option value="PGM">Paragominas</option><option value="STM">Santarém</option><option value="TAI">Tailândia</option></select></label>
          <label>Profissional<select value={professionalId} onChange={(event) => { setProfessionalId(event.target.value); setGenerated(false); }}><option value="ALL">Todos os profissionais</option>{activePeople.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
          <label>Data de referência<input type="date" value={referenceDate} onChange={(event) => { setReferenceDate(event.target.value); setGenerated(false); }} /></label>
          <button className="admin-primary" disabled={!selectedPeople.length} onClick={() => setGenerated(true)}>Gerar prévia</button>
        </div>
        {generated && primary && primaryStats ? <div className="biweekly-admin-preview">
          <div className="biweekly-admin-person"><div><small>{professionalId === "ALL" ? `Prévia do primeiro de ${selectedPeople.length} profissionais` : primary.unit}</small><h3>{primary.name}</h3><p>{primary.unit} · Sprint {primary.sprint} · {primaryStats.situation}</p></div></div>
          <div className="biweekly-admin-kpis"><article><small>Projetado</small><strong>{primaryStats.projected}%</strong></article><article><small>Realizado</small><strong>{primaryStats.realized}%</strong></article><article><small>Desvio</small><strong>{primaryStats.deviation > 0 ? "+" : ""}{primaryStats.deviation} p.p.</strong></article></div>
          <div className="biweekly-admin-sprints">{sprintMeta.map((sprint) => <span className={sprint.id < primary.sprint ? "complete" : sprint.id === primary.sprint ? "current" : ""} key={sprint.id}>Sprint {sprint.id}<small>{sprint.id < primary.sprint ? "Concluído" : sprint.id === primary.sprint ? "Atual" : "Previsto"}</small></span>)}</div>
          <div className="biweekly-admin-actions"><p>{selectedPeople.length} página(s) individual(is) serão geradas.</p><button className="export-button excel" onClick={exportExcel}>↓ Excel</button><button className="export-button pdf" onClick={() => window.print()}>↓ PDF</button><button className="admin-primary" onClick={exportPowerPoint}>↓ PowerPoint</button></div>
        </div> : <div className="biweekly-admin-empty">Configure os filtros e clique em <strong>Gerar prévia</strong>.</div>}
      </section>
    </>
  );
}

function safeText(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[character] || character));
}

function ReportCenter({ scope, house }: { scope: string; house?: string | null }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [unitFilter, setUnitFilter] = useState(house || "ALL");
  const [professionalFilter, setProfessionalFilter] = useState("ALL");
  const [professionals, setProfessionals] = useState<ManagedProfessional[]>([]);
  const [profiles, setProfiles] = useState<ProfessionalProfile[]>([]);
  const [schedules, setSchedules] = useState<Array<{
    professional_id: string; training_code: string; planned_date: string; updated_by: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<ReportKind | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch("/api/professionals").then((response) => response.json()),
      fetch(`/api/training-schedules?house=${house || "ALL"}`).then((response) => response.json()),
    ]).then(async ([peopleData, scheduleData]) => {
      const scopedPeople = (peopleData.professionals || []).filter((person: ManagedProfessional) =>
        person.active && (!house || person.house === house));
      const profileData = await Promise.all(scopedPeople.map((person: ManagedProfessional) =>
        fetch(`/api/professional-profile?id=${encodeURIComponent(person.id)}&house=${house || "ALL"}`)
          .then((response) => response.ok ? response.json() : null)));
      if (!active) return;
      setProfessionals(scopedPeople);
      setProfiles(profileData.filter(Boolean));
      setSchedules(scheduleData.schedules || []);
      setLoading(false);
    }).catch(() => {
      if (active) {
        const fallbackPeople = people
          .filter((person) => !house || person.house === house)
          .map((person, index) => ({ ...person, id: `report-seed-${index + 1}`, active: true }));
        setProfessionals(fallbackPeople);
        setLoading(false);
        setNotice("Visualização demonstrativa carregada. Na versão publicada, a extração usará os dados sincronizados.");
      }
    });
    return () => { active = false; };
  }, [house]);

  const unitPeople = professionals.filter((person) => unitFilter === "ALL" || person.house === unitFilter);
  const visiblePeople = unitPeople.filter((person) => professionalFilter === "ALL" || person.id === professionalFilter);
  const visibleIds = new Set(visiblePeople.map((person) => person.id));
  const visibleProfiles = profiles.filter((profile) => visibleIds.has(profile.professional.id));
  const visibleSchedules = schedules.filter((schedule) =>
    visibleIds.has(schedule.professional_id) && schedule.planned_date.startsWith(month));
  const completedCode = new Set(visibleProfiles.flatMap((profile) =>
    profile.progress.filter((item) => item.status === "APROVADO")
      .map((item) => `${profile.professional.id}::${item.training_code}`)));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function reportSections(kind: ReportKind): { title: string; rows: ReportRow[] }[] {
    const progressRows = visiblePeople.map((person) => ({
      Profissional: person.name, Unidade: person.unit, Casa: person.house,
      "Sprint atual": `Sprint ${person.sprint}`, "Progresso acumulado": `${person.progress}%`, Situação: person.status,
    }));
    const pendingRows = visibleProfiles.flatMap((profile) => {
      const approved = new Set(profile.progress.filter((item) => item.status === "APROVADO").map((item) => item.training_code));
      return trainingCatalog.filter((training) =>
        training.sprint === profile.professional.sprint && !approved.has(training.code))
        .map((training) => ({
          Profissional: profile.professional.name, Unidade: profile.professional.unit,
          Sprint: `Sprint ${training.sprint}`, Código: training.code, Treinamento: training.name,
          Tipo: training.type === "Prático" ? "Prático" : "CNHi", Situação: "Pendente",
        }));
    });
    const scheduleRows = visibleSchedules.map((schedule) => {
      const person = visiblePeople.find((item) => item.id === schedule.professional_id);
      const training = trainingCatalog.find((item) => item.code === schedule.training_code);
      const completed = completedCode.has(`${schedule.professional_id}::${schedule.training_code}`);
      const overdue = !completed && new Date(`${schedule.planned_date}T00:00:00`) < today;
      return {
        Profissional: person?.name || "Profissional", Unidade: person?.unit || "",
        Sprint: training ? `Sprint ${training.sprint}` : "", Código: schedule.training_code,
        Treinamento: training?.name || schedule.training_code, Tipo: training?.type || "",
        "Data programada": new Date(`${schedule.planned_date}T12:00:00`).toLocaleDateString("pt-BR"),
        Situação: completed ? "Concluída" : overdue ? "Vencida" : "No prazo",
      };
    });
    const adherenceRows = visiblePeople.map((person) => {
      const programmed = visibleSchedules.filter((item) => item.professional_id === person.id);
      const completed = programmed.filter((item) => completedCode.has(`${item.professional_id}::${item.training_code}`));
      return {
        Profissional: person.name, Unidade: person.unit, Programadas: programmed.length,
        Concluídas: completed.length, "No prazo": programmed.filter((item) =>
          !completedCode.has(`${item.professional_id}::${item.training_code}`) &&
          new Date(`${item.planned_date}T00:00:00`) >= today).length,
        Vencidas: programmed.filter((item) =>
          !completedCode.has(`${item.professional_id}::${item.training_code}`) &&
          new Date(`${item.planned_date}T00:00:00`) < today).length,
        Aderência: `${programmed.length ? Math.round((completed.length / programmed.length) * 100) : 0}%`,
      };
    });
    const documentLabels: Record<string, string> = {
      technical: "Avaliação Teórica", practical: "Avaliação Prática",
      behavioral: "Avaliação Comportamental", one_to_one: "Avaliação 1:1",
    };
    const documentsRows = visibleProfiles.flatMap((profile) =>
      Object.entries(documentLabels).map(([type, label]) => {
        const delivered = profile.evaluations.some((item) =>
          item.sprint === profile.professional.sprint && item.evaluation_type === type && item.status === "OK");
        return {
          Profissional: profile.professional.name, Unidade: profile.professional.unit,
          Sprint: `Sprint ${profile.professional.sprint}`, Documento: label,
          Situação: delivered ? "Entregue" : "Pendente",
        };
      }));
    const sections = {
      progress: [{ title: "Progresso dos profissionais", rows: progressRows }],
      pending: [{ title: "Treinamentos pendentes", rows: pendingRows }],
      schedule: [{ title: "Programação mensal", rows: scheduleRows }],
      adherence: [{ title: "Aderência mensal", rows: adherenceRows }],
      documents: [{ title: "Documentos", rows: documentsRows }],
      complete: [
        { title: "Progresso dos profissionais", rows: progressRows },
        { title: "Treinamentos pendentes", rows: pendingRows },
        { title: "Programação mensal", rows: scheduleRows },
        { title: "Aderência mensal", rows: adherenceRows },
        { title: "Documentos", rows: documentsRows },
      ],
    };
    return sections[kind];
  }

  async function exportExcel(kind: ReportKind) {
    setExporting(kind);
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    reportSections(kind).forEach((section) => {
      const rows = section.rows.length ? section.rows : [{ Informação: "Nenhum registro encontrado para os filtros selecionados." }];
      const worksheet = XLSX.utils.json_to_sheet(rows);
      worksheet["!cols"] = Object.keys(rows[0]).map((key) => ({
        wch: Math.min(55, Math.max(key.length + 2, ...rows.map((row) => String(row[key] ?? "").length + 2))),
      }));
      XLSX.utils.book_append_sheet(workbook, worksheet, section.title.slice(0, 31));
    });
    const definition = reportDefinitions.find((item) => item.id === kind);
    XLSX.writeFile(workbook, `Chave_do_Saber_${definition?.title.replace(/\s+/g, "_")}_${month}.xlsx`);
    setExporting(null);
    setNotice("Relatório Excel gerado com os filtros selecionados.");
  }

  function exportPdf(kind: ReportKind) {
    setExporting(kind);
    const definition = reportDefinitions.find((item) => item.id === kind);
    const sections = reportSections(kind);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${safeText(definition?.title)}</title>
      <style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial;color:#182237}h1{color:#0b2d6b;margin:0 0 5px}h2{color:#174c9e;margin:22px 0 7px}p{color:#68758a}table{width:100%;border-collapse:collapse;margin-bottom:18px}th{background:#0b2d6b;color:white;text-align:left}th,td{border:1px solid #dce3ed;padding:6px;vertical-align:top}tr:nth-child(even){background:#f5f8fc}.meta{display:flex;gap:28px;border-bottom:3px solid #ffd719;padding-bottom:12px}</style>
      </head><body><h1>Programa Chave do Saber</h1><div class="meta"><p><b>${safeText(definition?.title)}</b></p><p>${safeText(scope)}</p><p>Referência: ${safeText(month)}</p><p>Emitido em ${new Date().toLocaleString("pt-BR")}</p></div>
      ${sections.map((section) => {
      const columns = Object.keys(section.rows[0] || { Informação: "" });
      return `<h2>${safeText(section.title)}</h2>${section.rows.length ? `<table><thead><tr>${columns.map((column) => `<th>${safeText(column)}</th>`).join("")}</tr></thead><tbody>${section.rows.map((row) => `<tr>${columns.map((column) => `<td>${safeText(row[column])}</td>`).join("")}</tr>`).join("")}</tbody></table>` : "<p>Nenhum registro encontrado para os filtros selecionados.</p>"}`;
    }).join("")}<script>window.onload=()=>window.print()<\/script></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    setExporting(null);
    setNotice("A versão para PDF foi aberta. Selecione “Salvar como PDF” na impressão.");
  }

  const totalProgrammed = visibleSchedules.length;
  const totalCompleted = visibleSchedules.filter((item) =>
    completedCode.has(`${item.professional_id}::${item.training_code}`)).length;
  const averageProgress = visiblePeople.length
    ? Math.round(visiblePeople.reduce((sum, person) => sum + Number(person.progress || 0), 0) / visiblePeople.length) : 0;

  return (
    <>
      <div className="page-heading report-heading">
        <div><p className="eyebrow">Central de exportação</p><h1>Relatórios</h1><p>Extraia dados atualizados em Excel ou PDF conforme seu nível de acesso.</p></div>
        <div className="report-filters">
          {!house && <select value={unitFilter} onChange={(event) => { setUnitFilter(event.target.value); setProfessionalFilter("ALL"); }} aria-label="Filtrar unidade">
            <option value="ALL">Todas as casas</option><option value="ANA">Ananindeua</option><option value="PGM">Paragominas</option><option value="STM">Santarém</option><option value="TAI">Tailândia</option>
          </select>}
          <select value={professionalFilter} onChange={(event) => setProfessionalFilter(event.target.value)} aria-label="Filtrar profissional">
            <option value="ALL">Todos os profissionais</option>
            {unitPeople.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} aria-label="Mês de referência" />
          <span className="database-badge">{scope}</span>
        </div>
      </div>
      {notice && <div className="notice"><span>✓</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}
      <section className="metric-grid report-metrics">
        <article><span className="metric-icon blue">♟</span><div><p>Profissionais</p><strong>{visiblePeople.length}</strong><small>ativos no escopo</small></div></article>
        <article><span className="metric-icon green">%</span><div><p>Avanço médio</p><strong>{averageProgress}%</strong><small>progresso acumulado</small></div></article>
        <article><span className="metric-icon yellow">▦</span><div><p>Programadas</p><strong>{totalProgrammed}</strong><small>no mês selecionado</small></div></article>
        <article><span className="metric-icon orange">✓</span><div><p>Aderência</p><strong>{totalProgrammed ? Math.round((totalCompleted / totalProgrammed) * 100) : 0}%</strong><small>{totalCompleted} de {totalProgrammed} concluídas</small></div></article>
      </section>
      <section className="report-grid">
        {reportDefinitions.map((report) => <article className={`panel report-card ${report.id === "complete" ? "featured" : ""}`} key={report.id}>
          <span>{report.number}</span><div><h2>{report.title}</h2><p>{report.description}</p></div>
          <div className="report-actions">
            <button className="export-button excel" disabled={loading || exporting === report.id} onClick={() => exportExcel(report.id)}>↓ Excel</button>
            <button className="export-button pdf" disabled={loading || exporting === report.id} onClick={() => exportPdf(report.id)}>↓ PDF</button>
          </div>
        </article>)}
      </section>
      {loading && <div className="report-loading">Preparando os dados dos relatórios...</div>}
      <p className="report-footnote">Os relatórios respeitam automaticamente a unidade do login. BASE CNHI confirma cursos CNHi, TT AG confirma práticos e GEST DE DOC confirma documentos.</p>
    </>
  );
}

function PortalModule({ module, scope, house }: { module: "Relatórios" | "Configurações" | "Guia"; scope: string; house?: string | null }) {
  const [supportNotice, setSupportNotice] = useState("");
  const [selectedGuideFlow, setSelectedGuideFlow] = useState<"integration" | number>("integration");
  const [guideFlowZoomed, setGuideFlowZoomed] = useState(false);

  if (module === "Relatórios") {
    return <ReportCenter scope={scope} house={house} />;
  }

  if (module === "Configurações") {
    const profileName = scope.startsWith("Administrador") ? "Administrador Geral"
      : scope.startsWith("Assistente") ? "Assistente de RH"
      : scope.startsWith("Visualizador") ? "Visualizador"
      : "Supervisor da unidade";
    const scopeLabel = house ? `Unidade ${house}` : "Todas as unidades";
    const permissions = profileName === "Administrador Geral"
      ? ["Gestão de profissionais", "Gestão de usuários", "Todas as unidades", "Relatórios completos"]
      : profileName === "Assistente de RH"
      ? ["Atualização CNHi", "Avaliações", "Comportamental", "Todas as unidades"]
      : profileName === "Visualizador"
      ? ["Consulta de profissionais", "Consulta de treinamentos", "Relatórios da unidade", "Somente leitura"]
      : ["Cronograma da unidade", "Validações práticas", "Envio de documentos", "Profissionais da unidade"];
    return (
      <>
        <div className="page-heading">
          <div><p className="eyebrow">Conta e preferências</p><h1>Configurações</h1><p>Consulte os dados do acesso, permissões e orientações de segurança da sua conta.</p></div>
          <span className="database-badge">{scope}</span>
        </div>
        {supportNotice && <div className="notice"><span>i</span>{supportNotice}<button onClick={() => setSupportNotice("")}>×</button></div>}
        <section className="panel settings-direct-panel">
          <div className="settings-direct-head"><span>♙</span><div><small>Perfil conectado</small><h2>{profileName}</h2><p>{scopeLabel} · acesso ativo e protegido</p></div><b className="status success">Ativo</b></div>
          <div className="settings-direct-content">
            <div><h3>Permissões</h3><div className="settings-direct-permissions">{permissions.map((permission) => <span key={permission}>✓ {permission}</span>)}</div></div>
            <div><h3>Conta e segurança</h3><p>O conteúdo é filtrado conforme o seu perfil. Senha, unidade e permissões são alteradas somente pelo Administrador Geral.</p><button className="outline-button" onClick={() => setSupportNotice("Solicitação de acesso: entre em contato com o Administrador Geral ou com treinamentos@agromaxnh.com.br.")}>Solicitar suporte</button></div>
          </div>
          <div className="settings-direct-foot"><span>i</span>Treinamentos, avaliações, documentos e cronogramas permanecem separados por responsabilidade, com históricos preservados.</div>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Orientações de uso</p><h1>Guia do programa</h1><p>Um roteiro rápido para utilizar o Portal Chave do Saber corretamente.</p></div>
        <span className="database-badge">Disponível para todos</span>
      </div>
      <section className="guide-identity">
        <div className="guide-section-heading">
          <div>
            <p className="eyebrow">Agromax New Holland</p>
            <h2>Nossa Identidade</h2>
            <p>Os direcionadores que orientam nossas decisões, relações e resultados.</p>
          </div>
        </div>
        <div className="identity-grid">
          {[
            ["Negócio", "Soluções para o agronegócio."],
            ["Propósito", "Cuidar das pessoas que trabalham no campo, produzindo com responsabilidade, para alimentar o mundo."],
            ["Missão", "Oferecer soluções inovadoras e eficientes, compartilhando nossas experiências e respeitando a sociedade e o meio ambiente."],
            ["Valores", "Ética · Valorização das Pessoas · Atitude Inovadora · Cuidado com o Cliente · Resultados Sustentáveis."],
            ["Visão", "Ser referência no agronegócio nacional em excelência técnica, qualidade, agilidade e inovação, por meio do desenvolvimento contínuo de pessoas."],
          ].map(([title, description], index) => (
            <article key={title} className={`identity-card identity-card-${index + 1}`}>
              <span className="identity-icon" aria-hidden="true">
                <img src={`/assets/guide/identity-${index + 1}.png`} alt="" />
              </span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </article>
          ))}
        </div>
      </section>
      <section className="guide-about" aria-label="Apresentação institucional da Agromax">
        <article className="guide-about-feature guide-about-feature-presence">
          <div className="guide-about-photo">
            <img
              src="/assets/guide/new-holland-t6-presenca.webp"
              alt="Trator New Holland T6 trabalhando no campo"
            />
          </div>
          <div className="guide-about-copy">
            <div className="guide-about-title">
              <span aria-hidden="true">01</span>
              <div>
                <p className="eyebrow">Agromax no Pará</p>
                <h2>Presença da Agromax</h2>
              </div>
            </div>
            <p>
              Com quatro lojas estrategicamente localizadas em Ananindeua, Paragominas,
              Santarém e Tailândia, a Agromax está presente em diferentes regiões do
              Pará, atendendo produtores rurais com proximidade, agilidade e eficiência.
              Nossa equipe qualificada oferece suporte completo, desde a comercialização
              de máquinas agrícolas até os serviços de pós-venda e as soluções em
              tecnologia de precisão.
            </p>
            <p>
              Como representante autorizada New Holland, a Agromax também mantém
              parcerias estratégicas com importantes marcas do mercado agrícola. Essa
              atuação amplia nosso portfólio de produtos e implementos e nos permite
              oferecer soluções completas, adequadas às necessidades de cada cliente,
              aos diferentes tipos de cultivo e às diversas práticas agrícolas.
            </p>
            <div className="guide-about-highlights" aria-label="Destaques da presença Agromax">
              <span><strong>4</strong> unidades no Pará</span>
              <span><strong>NH</strong> representante autorizada</span>
            </div>
          </div>
        </article>
        <article className="guide-about-feature guide-about-feature-operation">
          <div className="guide-about-copy">
            <div className="guide-about-title">
              <span aria-hidden="true">02</span>
              <div>
                <p className="eyebrow">Excelência reconhecida</p>
                <h2>Atuação da Agromax</h2>
              </div>
            </div>
            <p>
              O compromisso da Agromax com a qualidade e a excelência foi reconhecido
              pela fábrica por meio da Certificação Premium do programa Dealer
              Standard. A conquista reflete o trabalho contínuo para atender aos mais
              elevados padrões de qualidade na estrutura das lojas, no relacionamento
              com os clientes e nos serviços prestados.
            </p>
            <p>
              Mais do que produtos, entregamos confiança, compromisso e soluções que
              contribuem para o dia a dia do produtor rural. Trabalhamos lado a lado
              com nossos clientes, construindo relações duradouras, crescendo em
              conjunto e colaborando para o desenvolvimento do agronegócio no Pará.
            </p>
            <div className="guide-about-highlights" aria-label="Destaques da atuação Agromax">
              <span><strong>Premium</strong> Dealer Standard</span>
              <span><strong>+</strong> confiança e compromisso</span>
            </div>
          </div>
          <div className="guide-about-photo">
            <img
              src="/assets/guide/new-holland-t6-atuacao.webp"
              alt="Trator New Holland T6 em operação agrícola"
            />
          </div>
        </article>
      </section>
      <section className="guide-houses">
        <div className="guide-houses-heading">
          <div>
            <p className="eyebrow">Presença Agromax</p>
            <h2>Conheça nossas casas</h2>
            <p>Quatro unidades conectadas pelo mesmo compromisso com o desenvolvimento técnico.</p>
          </div>
          <span>4 unidades</span>
        </div>
        <div className="houses-grid">
          {[
            ["TAI", "Tailândia", "/assets/casas/tailandia.jpeg"],
            ["STM", "Santarém", "/assets/casas/santarem.jpeg"],
            ["ANA", "Ananindeua", "/assets/casas/ananindeua.jpeg"],
            ["PGM", "Paragominas", "/assets/casas/paragominas.jpeg"],
          ].map(([code, city, photo]) => (
            <article className="house-card" key={code}>
              <img src={photo} alt={`Unidade Agromax de ${city}`} />
              <div className="house-card-overlay" />
              <div className="house-card-copy">
                <span>{code}</span>
                <div>
                  <small>Unidade Agromax</small>
                  <h3>{city}</h3>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <div className="guide-flow-heading">
        <p className="eyebrow">Jornada do profissional</p>
        <h2>Fluxo do Programa Chave do Saber</h2>
        <p>O Onboarding acontece uma única vez; depois, o ciclo do Sprint se repete até a conclusão da trilha.</p>
      </div>
      <section className="guide-bpm guide-bizagi" aria-label="Fluxos originais do Bizagi do Programa Chave do Saber">
        <div className="bpm-stage bpm-cycle">
          <header><span>Fluxo oficial</span><strong>Selecione a etapa</strong></header>
          <div className="bpm-flow-selector" aria-label="Selecione a Integração ou um Sprint para visualizar o fluxo" role="tablist">
            <button type="button" role="tab" aria-selected={selectedGuideFlow === "integration"} className={`bpm-integration-tab ${selectedGuideFlow === "integration" ? "active" : ""}`} onClick={() => setSelectedGuideFlow("integration")}>
              Integração <small>Etapa inicial</small>
            </button>
            <div className="bpm-sprints">
              {[1, 2, 3, 4, 5, 6].map((sprint) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedGuideFlow === sprint}
                  className={selectedGuideFlow === sprint ? "active" : ""}
                  onClick={() => setSelectedGuideFlow(sprint)}
                  key={sprint}
                >
                  Sprint {sprint}{sprint === 3 && <small>+ Parceiros</small>}
                </button>
              ))}
            </div>
          </div>
          <div className="bpm-selected-title">
            <div><small>Fluxo selecionado</small><strong>{selectedGuideFlow === "integration" ? "Integração · Etapa inicial" : `Sprint ${selectedGuideFlow} · ${sprintMeta[selectedGuideFlow - 1].label}`}</strong></div>
            <button type="button" className="bpm-zoom-button" onClick={() => setGuideFlowZoomed(true)} aria-label={`Ampliar fluxo de ${selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`}`}>
              ⛶ Ampliar fluxo
            </button>
          </div>
          <div className="bizagi-flow-viewer" role="tabpanel" aria-label={`Fluxo original do Bizagi de ${selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`}`}>
            <button type="button" onClick={() => setGuideFlowZoomed(true)} title="Clique para ampliar o fluxo">
              <img
                key={selectedGuideFlow}
                src={selectedGuideFlow === "integration" ? "/assets/guide/integracao.png" : `/assets/guide/sprints/sprint-${selectedGuideFlow}.png`}
                alt={`Fluxo de ${selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`} exportado do Bizagi`}
              />
            </button>
          </div>
        </div>
      </section>
      {guideFlowZoomed && (
        <div className="bizagi-zoom-backdrop" role="dialog" aria-modal="true" aria-label={`Fluxo ampliado de ${selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`}`} onClick={() => setGuideFlowZoomed(false)}>
          <div className="bizagi-zoom" onClick={(event) => event.stopPropagation()}>
            <header><strong>Fluxo de {selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`}</strong><button type="button" onClick={() => setGuideFlowZoomed(false)} aria-label="Fechar fluxo ampliado">×</button></header>
            <div><img src={selectedGuideFlow === "integration" ? "/assets/guide/integracao.png" : `/assets/guide/sprints/sprint-${selectedGuideFlow}.png`} alt={`Fluxo ampliado de ${selectedGuideFlow === "integration" ? "Integração" : `Sprint ${selectedGuideFlow}`} exportado do Bizagi`} /></div>
          </div>
        </div>
      )}
    </>
  );
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const initialProfessionals: ManagedProfessional[] = people.map((person, index) => ({
    ...person,
    id: `seed-prof-${index + 1}`,
    active: !person.name.toLowerCase().includes("desligado"),
  }));
  const initialUsers: PortalUser[] = [
    { id: "seed-user-1", name: "Rennan Silva", email: "admin@agromaxnh.com.br", role: "Administrador Geral", house: null, active: true },
    { id: "seed-user-2", name: "Supervisor de Serviços", email: "supervisor@agromaxnh.com.br", role: "Supervisor", house: "ANA", active: true },
    { id: "seed-user-3", name: "Unidade Ananindeua", email: "ana@agromaxnh.com.br", role: "Supervisor", house: "ANA", active: true },
    { id: "seed-user-4", name: "Unidade Paragominas", email: "pgm@agromaxnh.com.br", role: "Supervisor", house: "PGM", active: true },
    { id: "seed-user-5", name: "Unidade Santarém", email: "stm@agromaxnh.com.br", role: "Supervisor", house: "STM", active: true },
    { id: "seed-user-6", name: "Unidade Tailândia", email: "tai@agromaxnh.com.br", role: "Supervisor", house: "TAI", active: true },
    { id: "seed-user-rh", name: "Assistente de RH", email: "treinamentos@agromaxnh.com.br", role: "Assistente de RH", house: null, active: true },
  ];
  const [active, setActive] = useState("Profissionais");
  const [professionals, setProfessionals] = useState(initialProfessionals);
  const [users, setUsers] = useState(initialUsers);
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [indicatorUnit, setIndicatorUnit] = useState("ALL");
  const [indicatorStatus, setIndicatorStatus] = useState("Ativos");
  const [search, setSearch] = useState("");
  const [showProfessionalForm, setShowProfessionalForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [academyFile, setAcademyFile] = useState<File | null>(null);
  const [academyPreview, setAcademyPreview] = useState<AcademyPreview | null>(null);
  const [academyRows, setAcademyRows] = useState<AcademyRow[]>([]);
  const [importHistory, setImportHistory] = useState<ImportHistory[]>([]);
  const [selectedImportHistory, setSelectedImportHistory] = useState<ImportHistory | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [advancements, setAdvancements] = useState<SprintAdvancement[]>([]);
  const [manualProfessionalId, setManualProfessionalId] = useState("");
  const [manualTrainingCode, setManualTrainingCode] = useState("");
  const [manualCompletedAt, setManualCompletedAt] = useState("");
  const [manualBusy, setManualBusy] = useState(false);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  async function loadAdminNotifications() {
    try {
      const response = await fetch("/api/notifications?role=admin&viewerKey=admin-geral");
      if (response.ok) setNotifications((await response.json()).notifications || []);
    } catch { /* O painel continua disponível se os avisos estiverem temporariamente indisponíveis. */ }
  }

  useEffect(() => {
    loadAdminNotifications();
    const timer = window.setInterval(loadAdminNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function readAdminNotification(item: PortalNotification) {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ viewerKey: "admin-geral", notificationId: item.id }) });
    setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, is_read: 1 } : notification));
    setNotificationsOpen(false);
    if (["Profissionais", "Usuários", "Histórico de importações", "Trilha e Sprints", "Indicadores", "Relatórios", "Report Quinzenal", "Configurações", "Guia"].includes(item.target_module)) setActive(item.target_module);
  }

  async function readAllAdminNotifications() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ viewerKey: "admin-geral", all: true }) });
    setNotifications((current) => current.map((notification) => ({ ...notification, is_read: 1 })));
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/professionals").then((response) => response.ok ? response.json() : Promise.reject()),
      fetch("/api/users").then((response) => response.ok ? response.json() : Promise.reject()),
    ]).then(([professionalData, userData]) => {
      if (professionalData.professionals?.length) setProfessionals(professionalData.professionals);
      if (userData.users?.length) setUsers(userData.users);
    }).catch(() => {
      setNotice("Dados demonstrativos carregados. A sincronização será ativada após a publicação.");
    });
  }, []);

  useEffect(() => {
    if (active === "Histórico de importações") {
      fetch("/api/academy-import").then((response) => response.json())
        .then((data) => setImportHistory(data.history || [])).catch(() => undefined);
    }
    if (active === "Trilha e Sprints") {
      fetch("/api/sprint-advancements").then((response) => response.json())
        .then((data) => setAdvancements(data.advancements || [])).catch(() => undefined);
    }
  }, [active]);

  const visibleProfessionals = useMemo(() => professionals.filter((person) => {
    const matchesStatus = statusFilter === "Todos" || (statusFilter === "Ativos" ? person.active : !person.active);
    return matchesStatus && person.name.toLowerCase().includes(search.toLowerCase());
  }), [professionals, search, statusFilter]);

  async function toggleProfessional(person: ManagedProfessional) {
    const nextActive = !person.active;
    setProfessionals((current) => current.map((item) => item.id === person.id ? { ...item, active: nextActive } : item));
    try {
      const response = await fetch("/api/professionals", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: person.id, active: nextActive, status: nextActive ? "Não iniciado" : "Inativo" }),
      });
      if (!response.ok) throw new Error();
      setNotice(`${person.name} foi ${nextActive ? "reativado" : "inativado"}.`);
    } catch {
      setNotice("Alteração aplicada nesta visualização; a sincronização não respondeu.");
    }
  }

  async function addProfessional(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const house = String(form.get("house"));
    const unitMap: Record<string, string> = { ANA: "Ananindeua", PGM: "Paragominas", STM: "Santarém", TAI: "Tailândia" };
    const payload = { name: String(form.get("name")), position: String(form.get("position")), house, unit: unitMap[house], sprint: Number(form.get("sprint")) };
    try {
      const response = await fetch("/api/professionals", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setProfessionals((current) => [...current, data.professional]);
      setShowProfessionalForm(false);
      setNotice("Profissional cadastrado com sucesso.");
    } catch {
      setNotice("Não foi possível concluir o cadastro agora.");
    }
  }

  async function addUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    const payload = {
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim().toLowerCase(),
      password: String(form.get("password") || ""),
      role: String(form.get("role") || "").trim(),
      house: String(form.get("house") || "").trim() || null,
    };

    if (!payload.name) {
      setNotice("Informe o nome do usuário.");
      return;
    }

    if (!payload.email.endsWith("@agromaxnh.com.br")) {
      setNotice("Utilize um e-mail corporativo terminado em @agromaxnh.com.br.");
      return;
    }

    if (payload.password.length < 8) {
      setNotice("A senha temporária deve possuir pelo menos 8 caracteres.");
      return;
    }

    if (!payload.role) {
      setNotice("Selecione um perfil.");
      return;
    }

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Não foi possível cadastrar o usuário.");
      }

      setUsers((current) => [...current, data.user]);
      formElement.reset();
      setShowUserForm(false);
      setNotice("Usuário cadastrado com sucesso.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o usuário."
      );
    }
  }

  async function toggleUser(user: PortalUser) {
    const nextActive = !user.active;
    setUsers((current) => current.map((item) => item.id === user.id ? { ...item, active: nextActive } : item));
    await fetch("/api/users", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, active: nextActive }),
    }).catch(() => undefined);
    setNotice(`Acesso de ${user.name} ${nextActive ? "reativado" : "bloqueado"}.`);
  }

  const manualProfessional = professionals.find((person) => person.id === manualProfessionalId);
  const manualTrainingOptions = cnhiCatalog.filter((training) => manualProfessional && training.sprint <= manualProfessional.sprint);

  async function saveManualCompletion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!manualProfessionalId || !manualTrainingCode || !manualCompletedAt) {
      setNotice("Selecione o profissional, o treinamento e a data real de realização.");
      return;
    }
    setManualBusy(true);
    try {
      const response = await fetch("/api/manual-training-completions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actorRole: "admin", professionalId: manualProfessionalId, trainingCode: manualTrainingCode, completedAt: manualCompletedAt, changedBy: "Administrador Geral" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice(`${data.training} marcado como concluído para ${data.professional}.`);
      setManualTrainingCode(""); setManualCompletedAt("");
      const [historyResponse, professionalsResponse] = await Promise.all([fetch("/api/academy-import"), fetch("/api/professionals")]);
      setImportHistory((await historyResponse.json()).history || []);
      setProfessionals((await professionalsResponse.json()).professionals || professionals);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível registrar a conclusão manual.");
    } finally { setManualBusy(false); }
  }

  const renderManualCompletion = () => (
    <>
      <div className="page-heading admin-heading"><div><p className="eyebrow">Acesso exclusivo do administrador</p><h1>Conclusão manual de treinamento</h1><p>Registre uma conclusão somente após confirmar a data real em que o profissional realizou o treinamento.</p></div><span className="database-badge">Administrador Geral</span></div>
      <section className="panel schedule-form-panel">
        <form className="schedule-form" onSubmit={saveManualCompletion}>
          <label>Profissional<select required value={manualProfessionalId} onChange={(event) => { setManualProfessionalId(event.target.value); setManualTrainingCode(""); }}><option value="">Selecione</option>{professionals.filter((person) => person.active).map((person) => <option key={person.id} value={person.id}>{person.name} · {person.house}</option>)}</select></label>
          <label>Treinamento CNHi<select required disabled={!manualProfessional} value={manualTrainingCode} onChange={(event) => setManualTrainingCode(event.target.value)}><option value="">Selecione</option>{manualTrainingOptions.map((training) => <option key={training.code} value={training.code}>Sprint {training.sprint} · {training.name}</option>)}</select></label>
          <label>Data real de realização<input required type="date" max={new Date().toISOString().slice(0, 10)} value={manualCompletedAt} onChange={(event) => setManualCompletedAt(event.target.value)} /></label>
          <button className="admin-primary" disabled={manualBusy || !manualProfessionalId || !manualTrainingCode || !manualCompletedAt}>{manualBusy ? "Salvando..." : "Marcar como concluído"}</button>
        </form>
        <p className="schedule-lock-note">O lançamento será identificado como manual, registrará o Administrador Geral como responsável e atualizará automaticamente o progresso. A Assistente de RH não possui acesso a esta função.</p>
      </section>
    </>
  );

  async function validateAcademyFile() {
    if (!academyFile) { setNotice("Selecione primeiro a planilha exportada da CNHi Academy."); return; }
    setImportBusy(true); setAcademyPreview(null); setAcademyRows([]);
    const form = new FormData();
    form.append("file", academyFile);
    try {
      const response = await fetch("/api/academy-import", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setAcademyPreview(data.preview); setAcademyRows(data.rows);
      setNotice("Planilha validada. Revise o resumo antes de confirmar.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível validar a planilha.");
    } finally { setImportBusy(false); }
  }

  async function applyAcademyImport() {
    if (!academyPreview || !academyRows.length) return;
    setImportBusy(true);
    try {
      const response = await fetch("/api/academy-import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: academyPreview.filename, importedBy: "Administrador Geral", rows: academyRows, unmatched: academyPreview.unmatched }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice(`Atualização concluída: ${data.summary.inserted} inseridos, ${data.summary.updated} alterados, ${data.summary.unchanged} mantidos e ${data.summary.errors} com erro.`);
      setAcademyFile(null); setAcademyPreview(null); setAcademyRows([]);
      const [historyResponse, professionalsResponse] = await Promise.all([fetch("/api/academy-import"), fetch("/api/professionals")]);
      setImportHistory((await historyResponse.json()).history || []);
      setProfessionals((await professionalsResponse.json()).professionals || professionals);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível aplicar a atualização.");
    } finally { setImportBusy(false); }
  }

  const renderProfessionals = () => (
    <>
      <div className="page-heading admin-heading">
        <div><p className="eyebrow">Administração geral</p><h1>Gestão de profissionais</h1><p>Cadastre, atualize e controle quem participa da Trilha Chave do Saber.</p></div>
        <button className="admin-primary" onClick={() => setShowProfessionalForm(true)}>＋ Novo profissional</button>
      </div>
      <section className="metric-grid admin-metrics">
        <article><span className="metric-icon blue">♟</span><div><p>Total cadastrado</p><strong>{professionals.length}</strong><small>com casa identificada</small></div></article>
        <article><span className="metric-icon green">✓</span><div><p>Ativos</p><strong>{professionals.filter((p) => p.active).length}</strong><small>participando da trilha</small></div></article>
        <article><span className="metric-icon orange">–</span><div><p>Inativos</p><strong>{professionals.filter((p) => !p.active).length}</strong><small>fora do acompanhamento</small></div></article>
        <article><span className="metric-icon yellow">⌂</span><div><p>Casas</p><strong>4</strong><small>ANA · PGM · STM · TAI</small></div></article>
      </section>
      <section className="panel admin-table-panel">
        <div className="admin-toolbar">
          <div className="segmented">{["Todos", "Ativos", "Inativos"].map((item) => <button key={item} className={statusFilter === item ? "active" : ""} onClick={() => setStatusFilter(item)}>{item}</button>)}</div>
          <div className="search">⌕ <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar profissional..." /></div>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Casa</th><th>Unidade</th><th>Sprint</th><th>Status</th><th>Ação</th></tr></thead><tbody>
          {visibleProfessionals.map((person) => <tr key={person.id}>
            <td><span className="avatar">{person.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><strong>{person.name}</strong></td>
            <td><span className="house-chip">{person.house}</span></td><td>{person.unit}</td><td>Sprint {person.sprint}</td>
            <td><span className={`status ${person.active ? "success" : "danger"}`}>{person.active ? "Ativo" : "Inativo"}</span></td>
            <td><button className={`state-button ${person.active ? "deactivate" : ""}`} onClick={() => toggleProfessional(person)}>{person.active ? "Inativar" : "Reativar"}</button></td>
          </tr>)}
        </tbody></table></div>
      </section>
    </>
  );

  const renderUsers = () => (
    <>
      <div className="page-heading admin-heading">
        <div><p className="eyebrow">Controle de acesso</p><h1>Usuários do portal</h1><p>Defina quem administra, supervisiona ou apenas visualiza o programa.</p></div>
        <button className="admin-primary" onClick={() => setShowUserForm(true)}>＋ Cadastrar usuário</button>
      </div>
      <section className="panel admin-table-panel">
        <div className="panel-title"><div><h2>Usuários cadastrados</h2><p>{users.filter((user) => user.active).length} acessos ativos</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Usuário</th><th>E-mail</th><th>Perfil</th><th>Casa</th><th>Status</th><th>Ação</th></tr></thead><tbody>
          {users.map((user) => <tr key={user.id}><td><span className="avatar">{user.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><strong>{user.name}</strong></td><td>{user.email}</td><td><span className="role-chip">{user.role}</span></td><td>{user.house || "Todas"}</td><td><span className={`status ${user.active ? "success" : "danger"}`}>{user.active ? "Ativo" : "Bloqueado"}</span></td><td><button className={`state-button ${user.active ? "deactivate" : ""}`} onClick={() => toggleUser(user)}>{user.active ? "Bloquear" : "Liberar"}</button></td></tr>)}
        </tbody></table></div>
      </section>
    </>
  );

  const renderAcademyImport = () => (
    <>
      <div className="page-heading admin-heading">
        <div><p className="eyebrow">Integração de dados</p><h1>Atualização CNHi Academy</h1><p>Importe a base do portal, revise as alterações e atualize o andamento das sprints com segurança.</p></div>
        {importHistory[0] && <span className="database-badge">Última atualização · {new Date(importHistory[0].created_at).toLocaleDateString("pt-BR")}</span>}
      </div>
      <section className="panel import-panel">
        <div className="import-step"><span>1</span><div><h2>Selecione a exportação</h2><p>Formatos aceitos: Excel (.xlsx, .xls) ou CSV. Limite de 15 MB.</p></div></div>
        <label className="upload-zone">
          <span className="upload-icon">⇧</span>
          <strong>{academyFile ? academyFile.name : "Clique para escolher a planilha"}</strong>
          <small>{academyFile ? `${(academyFile.size / 1024).toFixed(0)} KB · pronta para validar` : "Use a base completa exportada da CNHi Academy"}</small>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={(event) => { setAcademyFile(event.target.files?.[0] || null); setAcademyPreview(null); setAcademyRows([]); }} />
        </label>
        <div className="import-actions"><button className="admin-primary" disabled={!academyFile || importBusy} onClick={validateAcademyFile}>{importBusy ? "Processando..." : "Validar planilha"}</button></div>
      </section>
      {academyPreview && <section className="panel preview-panel">
        <div className="import-step"><span>2</span><div><h2>Prévia da atualização</h2><p>Aba reconhecida: <strong>{academyPreview.sheetName}</strong>. Nada foi alterado ainda.</p></div></div>
        <div className="preview-metrics">
          <article className="inserted"><small>Inseridos</small><strong>{academyPreview.insertedRows}</strong><span>novos registros</span></article>
          <article className="updated"><small>Alterados</small><strong>{academyPreview.updatedRows}</strong><span>dados diferentes da base atual</span></article>
          <article className="unchanged"><small>Sem alteração</small><strong>{academyPreview.unchangedRows}</strong><span>já estavam atualizados</span></article>
          <article className="errors"><small>Não vinculados / erros</small><strong>{academyPreview.errorRows}</strong><span>exigem conferência</span></article>
        </div>
        {academyPreview.unmatched.length > 0 && <div className="import-warning"><strong>⚠ {academyPreview.unmatched.length} profissionais não foram vinculados</strong><p>{academyPreview.unmatched.slice(0, 8).join(" · ")}{academyPreview.unmatched.length > 8 ? " · …" : ""}</p><small>Eles não serão criados automaticamente. Confira a grafia ou cadastre-os antes da importação.</small></div>}
        <div className="sample-table"><div className="panel-title"><div><h2>Detalhamento da comparação</h2><p>O que será inserido, alterado ou mantido antes da confirmação</p></div></div><div className="table-wrap"><table><thead><tr><th>Resultado</th><th>Profissional</th><th>Treinamento</th><th>Antes</th><th>Depois</th></tr></thead><tbody>
          {academyRows.slice().sort((a, b) => (a.changeType === "unchanged" ? 1 : 0) - (b.changeType === "unchanged" ? 1 : 0)).slice(0, 20).map((row, index) => <tr key={`${row.professionalId}-${row.trainingCode}-${index}`}><td><span className={`change-chip ${row.changeType || "unchanged"}`}>{row.changeType === "inserted" ? "Inserido" : row.changeType === "updated" ? "Alterado" : "Sem alteração"}</span></td><td><strong>{row.professionalName}</strong></td><td>{row.trainingCode} · {row.trainingName}</td><td>{row.previousStatus ? `${row.previousStatus}${row.previousCompletedAt ? ` · ${new Date(row.previousCompletedAt).toLocaleDateString("pt-BR")}` : ""}` : "Não existia"}</td><td>{row.status}{row.completedAt ? ` · ${new Date(row.completedAt).toLocaleDateString("pt-BR")}` : ""}</td></tr>)}
        </tbody></table></div></div>
        <div className="confirm-bar"><div><strong>Pronto para atualizar?</strong><span>O portal recalculará o progresso, sem avançar automaticamente o Sprint.</span></div><button className="admin-primary" disabled={importBusy} onClick={applyAcademyImport}>{importBusy ? "Atualizando..." : "Confirmar atualização"}</button></div>
      </section>}
      <section className="panel history-panel">
        <div className="panel-title"><div><h2>Histórico de importações</h2><p>Registro das bases aplicadas no portal</p></div></div>
        {importHistory.length ? <div className="table-wrap"><table><thead><tr><th>Data</th><th>Arquivo</th><th>Responsável</th><th>Inseridos</th><th>Alterados</th><th>Mantidos</th><th>Erros</th><th>Status</th></tr></thead><tbody>
          {importHistory.map((item) => <tr key={item.id}><td>{new Date(item.created_at).toLocaleString("pt-BR")}</td><td><strong>{item.filename}</strong></td><td>{item.imported_by}</td><td>{item.inserted_rows || 0}</td><td>{item.updated_rows || 0}</td><td>{item.unchanged_rows || 0}</td><td>{item.error_rows || 0}</td><td><span className="status success">Aplicada</span></td></tr>)}
        </tbody></table></div> : <div className="history-empty"><span>▥</span><p>Nenhuma atualização aplicada ainda.</p></div>}
      </section>
    </>
  );
  const renderImportHistory = () => (
    <><section className="panel history-panel">
      <div className="panel-title"><div><h2>Histórico de importações</h2><p>Responsável, data, horário e resultado das atualizações realizadas pela Assistente de RH.</p></div></div>
      {importHistory.length ? <div className="table-wrap"><table><thead><tr><th>Data e hora</th><th>Arquivo</th><th>Responsável</th><th>Inseridos</th><th>Alterados</th><th>Mantidos</th><th>Erros</th><th>Status</th><th>Detalhes</th></tr></thead><tbody>
        {importHistory.map((item) => <tr key={item.id}><td>{new Date(item.created_at).toLocaleString("pt-BR")}</td><td><strong>{item.filename}</strong></td><td>{item.imported_by}</td><td>{item.inserted_rows || 0}</td><td>{item.updated_rows || 0}</td><td>{item.unchanged_rows || 0}</td><td>{item.error_rows || 0}</td><td><span className="status success">Aplicada</span></td><td><button className="outline-button import-detail-button" onClick={() => setSelectedImportHistory(item)}>Ver detalhes</button></td></tr>)}
      </tbody></table></div> : <div className="history-empty"><span>▥</span><p>Nenhuma atualização aplicada ainda.</p></div>}
    </section>{selectedImportHistory && <div className="modal-backdrop"><div className="modal import-detail-modal"><div className="modal-head"><div><p>Alterações da base importada</p><h2>{selectedImportHistory.filename}</h2></div><button onClick={() => setSelectedImportHistory(null)}>×</button></div><div className="import-detail-body">
      <div className="import-detail-meta"><span><small>Realizada em</small><strong>{new Date(selectedImportHistory.created_at).toLocaleString("pt-BR")}</strong></span><span><small>Responsável</small><strong>{selectedImportHistory.imported_by}</strong></span></div>
      <div className="import-change-list"><div className="import-change-head"><h3>Treinamentos inseridos ou alterados</h3><span>{selectedImportHistory.details?.length || 0}</span></div>{selectedImportHistory.details?.length ? <div className="table-wrap"><table><thead><tr><th>Tipo</th><th>Profissional</th><th>Treinamento</th><th>Anterior</th><th>Novo</th></tr></thead><tbody>{selectedImportHistory.details.map((detail, index) => <tr key={`${detail.professionalName}-${detail.trainingCode}-${index}`}><td><span className={`import-change-type ${detail.changeType}`}>{detail.changeType === "inserted" ? "Inserido" : "Alterado"}</span></td><td><strong>{detail.professionalName}</strong><small className="table-subtitle">Sprint {detail.sprint}</small></td><td><strong>{detail.trainingName}</strong><small className="table-subtitle">{detail.trainingCode}</small></td><td>{detail.previousCompletedAt ? new Date(detail.previousCompletedAt).toLocaleDateString("pt-BR") : detail.previousStatus || "Não existia"}</td><td>{detail.newCompletedAt ? new Date(detail.newCompletedAt).toLocaleDateString("pt-BR") : detail.newStatus}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>i</span><p>Nenhum treinamento foi inserido ou alterado nesta importação.</p></div>}</div>
      <div className="import-change-list"><div className="import-change-head"><h3>Avaliações documentais</h3><span>{selectedImportHistory.document_details?.length || 0}</span></div>{selectedImportHistory.document_details?.length ? <div className="table-wrap"><table><thead><tr><th>Tipo</th><th>Profissional</th><th>Sprint</th><th>Avaliação</th></tr></thead><tbody>{selectedImportHistory.document_details.map((detail, index) => <tr key={`${detail.professionalName}-${detail.evaluationType}-${index}`}><td><span className={`import-change-type ${detail.changeType}`}>{detail.changeType === "inserted" ? "Inserida" : "Alterada"}</span></td><td><strong>{detail.professionalName}</strong></td><td>Sprint {detail.sprint}</td><td>{detail.evaluationType}{detail.filename ? ` · ${detail.filename}` : ""}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>✓</span><p>Nenhuma avaliação documental foi alterada pela importação.</p></div>}</div>
      <div className="import-change-list"><div className="import-change-head"><h3>Mudanças de Sprint</h3><span>{selectedImportHistory.sprint_changes?.length || 0}</span></div>{selectedImportHistory.sprint_changes?.length ? <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Anterior</th><th>Novo</th></tr></thead><tbody>{selectedImportHistory.sprint_changes.map((change, index) => <tr key={`${change.professionalName}-${index}`}><td><strong>{change.professionalName}</strong></td><td>Sprint {change.previousSprint}</td><td>Sprint {change.newSprint}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>✓</span><p>Nenhum profissional mudou de Sprint com esta importação.</p></div>}</div>
      {Boolean(selectedImportHistory.unmatched_names?.length) && <div className="import-unmatched"><strong>Nomes não identificados</strong><p>{selectedImportHistory.unmatched_names?.join(" · ")}</p></div>}
    </div></div></div>}</>
  );

  const renderTrailManagement = () => (
    <>
      <div className="page-heading admin-heading"><div><p className="eyebrow">Governança da trilha</p><h1>Trilha e Sprints</h1><p>Acompanhe a distribuição dos profissionais e os avanços confirmados pelo RH.</p></div></div>
      <section className="metric-grid admin-metrics">
        {[1, 2, 3, 4, 5, 6].map((sprint) => <article key={sprint}><span className="metric-icon blue">{sprint}</span><div><p>Sprint {sprint}</p><strong>{professionals.filter((person) => person.active && person.sprint === sprint).length}</strong><small>profissionais ativos</small></div></article>)}
      </section>
      <section className="panel admin-table-panel"><div className="panel-title"><div><h2>Avanços recentes</h2><p>Somente confirmações realizadas pela Assistente de RH</p></div></div>
        {advancements.length ? <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Unidade</th><th>Movimentação</th><th>Responsável</th><th>Data</th></tr></thead><tbody>
          {advancements.map((item) => <tr key={item.id}><td><strong>{item.professional_name}</strong></td><td>{item.unit}</td><td>Sprint {item.previous_sprint} → Sprint {item.new_sprint}</td><td>{item.advanced_by}</td><td>{new Date(item.advanced_at).toLocaleString("pt-BR")}</td></tr>)}
        </tbody></table></div> : <div className="history-empty"><span>◫</span><p>Nenhum avanço manual registrado ainda.</p></div>}
      </section>
    </>
  );

  const renderIndicators = () => {
    const indicatorProfessionals = professionals.filter((person) => {
      const matchesUnit = indicatorUnit === "ALL" || person.house === indicatorUnit;
      const matchesStatus = indicatorStatus === "Todos" ||
        (indicatorStatus === "Ativos" ? person.active : !person.active);
      return matchesUnit && matchesStatus;
    });
    const activeProfessionals = indicatorProfessionals.filter((person) => person.active);
    const averageProgress = activeProfessionals.length
      ? Math.round(activeProfessionals.reduce((sum, person) => sum + Number(person.progress || 0), 0) / activeProfessionals.length)
      : 0;
    const sprintCounts = [1, 2, 3, 4, 5, 6].map((sprint) => ({
      sprint,
      count: indicatorProfessionals.filter((person) => person.sprint === sprint).length,
    }));
    const largestSprintCount = Math.max(1, ...sprintCounts.map((item) => item.count));
    const units = [
      { code: "ANA", label: "Ananindeua" },
      { code: "PGM", label: "Paragominas" },
      { code: "STM", label: "Santarém" },
      { code: "TAI", label: "Tailândia" },
    ];

    return (
      <>
        <div className="page-heading admin-heading indicator-heading">
          <div><p className="eyebrow">Visão gerencial</p><h1>Indicadores</h1><p>Acompanhe a distribuição, o avanço e a situação dos profissionais no programa.</p></div>
          <div className="indicator-filters">
            <label>Casa<select value={indicatorUnit} onChange={(event) => setIndicatorUnit(event.target.value)}>
              <option value="ALL">Todas as casas</option>
              {units.map((unit) => <option key={unit.code} value={unit.code}>{unit.label}</option>)}
            </select></label>
            <label>Situação<select value={indicatorStatus} onChange={(event) => setIndicatorStatus(event.target.value)}>
              <option>Ativos</option><option>Inativos</option><option>Todos</option>
            </select></label>
          </div>
        </div>
        <section className="metric-grid admin-metrics">
          <article><span className="metric-icon blue">♟</span><div><p>Total no filtro</p><strong>{indicatorProfessionals.length}</strong><small>profissionais encontrados</small></div></article>
          <article><span className="metric-icon green">✓</span><div><p>Ativos</p><strong>{indicatorProfessionals.filter((person) => person.active).length}</strong><small>participando da trilha</small></div></article>
          <article><span className="metric-icon orange">–</span><div><p>Inativos</p><strong>{indicatorProfessionals.filter((person) => !person.active).length}</strong><small>fora do acompanhamento</small></div></article>
          <article><span className="metric-icon yellow">%</span><div><p>Avanço médio</p><strong>{averageProgress}%</strong><small>entre os profissionais ativos</small></div></article>
        </section>
        <section className="indicator-grid">
          <article className="panel sprint-indicator-panel">
            <div className="panel-title"><div><h2>Profissionais por Sprint</h2><p>Distribuição no filtro selecionado</p></div></div>
            <div className="sprint-bars">
              {sprintCounts.map((item) => <div className="sprint-bar-row" key={item.sprint}>
                <strong>Sprint {item.sprint}</strong>
                <div><span style={{ width: `${Math.max(item.count ? 8 : 0, (item.count / largestSprintCount) * 100)}%` }} /></div>
                <b>{item.count}</b>
              </div>)}
            </div>
          </article>
          <article className="panel unit-indicator-panel">
            <div className="panel-title"><div><h2>Comparativo por casa</h2><p>Profissionais e avanço médio</p></div></div>
            <div className="unit-indicator-list">
              {units.map((unit) => {
                const unitPeople = indicatorProfessionals.filter((person) => person.house === unit.code);
                const unitActive = unitPeople.filter((person) => person.active);
                const unitProgress = unitActive.length
                  ? Math.round(unitActive.reduce((sum, person) => sum + Number(person.progress || 0), 0) / unitActive.length)
                  : 0;
                return <div key={unit.code}><span className="house-chip">{unit.code}</span><div><strong>{unit.label}</strong><small>{unitPeople.length} profissionais</small></div><b>{unitProgress}%</b></div>;
              })}
            </div>
          </article>
        </section>
        <section className="panel admin-table-panel">
          <div className="panel-title"><div><h2>Detalhamento dos profissionais</h2><p>Sprint atual, progresso acumulado e situação</p></div></div>
          <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Casa</th><th>Sprint atual</th><th>Progresso</th><th>Situação</th></tr></thead><tbody>
            {indicatorProfessionals.map((person) => <tr key={person.id}>
              <td><span className="avatar">{person.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><strong>{person.name}</strong></td>
              <td><span className="house-chip">{person.house}</span></td><td>Sprint {person.sprint}</td>
              <td><strong>{Number(person.progress || 0)}%</strong></td>
              <td><span className={`status ${person.active ? "success" : "danger"}`}>{person.active ? "Ativo" : "Inativo"}</span></td>
            </tr>)}
          </tbody></table></div>
        </section>
      </>
    );
  };

  return (
    <main className="app-shell admin-shell">
      <aside>
        <LogoMark compact />
        <div className="admin-badge">Administrador Geral</div>
        <nav>
          {["Profissionais", "Conclusão manual", "Usuários", "Histórico de importações", "Trilha e Sprints", "Indicadores", "Relatórios", "Report Quinzenal", "Configurações", "Guia"].map((item, index) => <button key={item} className={active === item ? "active" : ""} onClick={() => setActive(item)}><span>{["♟", "✓", "◎", "▥", "◫", "▤", "▥", "◩", "⚙", "?"][index]}</span>{item}</button>)}
        </nav>
        <div className="sidebar-bottom"><button onClick={onLogout}><span>↪</span>Sair do portal</button><div className="portal-version">Portal Chave do Saber · v{PORTAL_VERSION}</div></div>
      </aside>
      <section className="workspace">
        <header><div className="mobile-brand"><LogoMark compact /></div><p>Área de administração e segurança</p><div className="header-actions"><div className="notification-center"><button className="notification-bell" aria-label={`Notificações: ${notifications.filter((item) => !item.is_read).length} não lidas`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>🔔{notifications.some((item) => !item.is_read) && <b>{Math.min(9, notifications.filter((item) => !item.is_read).length)}{notifications.filter((item) => !item.is_read).length > 9 ? "+" : ""}</b>}</button>{notificationsOpen && <div className="notification-popover"><div className="notification-head"><div><strong>Movimentações do portal</strong><small>{notifications.filter((item) => !item.is_read).length} não lidas</small></div><button onClick={readAllAdminNotifications} disabled={!notifications.some((item) => !item.is_read)}>Marcar todas como lidas</button></div><div className="notification-list">{notifications.map((item) => <button key={item.id} className={item.is_read ? "read" : "unread"} onClick={() => readAdminNotification(item)}><span className="notification-symbol">{item.target_module === "Cronograma" ? "▦" : item.title.includes("exclu") ? "−" : item.title.includes("alter") || item.title.includes("atualiz") ? "↻" : "+"}</span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString("pt-BR")} · {item.actor}</small></div>{!item.is_read && <i />}</button>)}{!notifications.length && <div className="notification-empty"><span>✓</span><strong>Tudo em dia</strong><p>Nenhuma movimentação recente foi registrada.</p></div>}</div></div>}</div><div className="profile"><span>AG</span><div><strong>Administrador Geral</strong><small>Acesso completo</small></div><button onClick={onLogout} title="Sair">⌄</button></div></div></header>
        <div className="page-content">
          {notice && <div className="notice"><span>✓</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}
          {active === "Profissionais" ? renderProfessionals() : active === "Conclusão manual" ? renderManualCompletion() : active === "Usuários" ? renderUsers() : active === "Histórico de importações" ? <><div className="page-heading admin-heading"><div><p className="eyebrow">Consulta gerencial</p><h1>Histórico de importações</h1><p>Confira quem atualizou a base, quando e qual foi o resultado. A importação é realizada pela Assistente de RH.</p></div></div>{renderImportHistory()}</> : active === "Trilha e Sprints" ? renderTrailManagement() : active === "Indicadores" ? renderIndicators() : active === "Report Quinzenal" ? <AdminBiweeklyReport professionals={professionals} /> : active === "Relatórios" || active === "Configurações" || active === "Guia" ? <PortalModule module={active} scope="Administrador Geral · Todas as casas" house={null} /> : null}
        </div>
      </section>
      {showProfessionalForm && <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><p>Novo cadastro</p><h2>Adicionar profissional</h2></div><button onClick={() => setShowProfessionalForm(false)}>×</button></div><form onSubmit={addProfessional}>
        <label>Nome completo<input name="name" required placeholder="Nome do profissional" /></label>
        <label>Cargo ou função<input name="position" required placeholder="Ex.: Técnico de Serviços" /></label>
        <div className="form-grid"><label>Casa<select name="house" required><option value="ANA">ANA — Ananindeua</option><option value="PGM">PGM — Paragominas</option><option value="STM">STM — Santarém</option><option value="TAI">TAI — Tailândia</option></select></label><label>Sprint inicial<select name="sprint">{[1, 2, 3, 4, 5, 6].map((number) => <option key={number} value={number}>Sprint {number}</option>)}</select></label></div>
        <div className="modal-actions"><button type="button" onClick={() => setShowProfessionalForm(false)}>Cancelar</button><button className="admin-primary" type="submit">Cadastrar profissional</button></div>
      </form></div></div>}
      {showUserForm && <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><p>Novo acesso</p><h2>Cadastrar usuário</h2></div><button type="button" onClick={() => setShowUserForm(false)}>×</button></div><form onSubmit={addUser}>
        <label>Nome completo<input name="name" required minLength={2} maxLength={120} placeholder="Nome do usuário" /></label>
        <label>E-mail corporativo<input name="email" type="email" required maxLength={254} pattern=".+@agromaxnh\.com\.br" title="Use um e-mail terminado em @agromaxnh.com.br" placeholder="usuario@agromaxnh.com.br" autoComplete="email" /></label>
        <label>Senha temporária<input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" placeholder="Mínimo de 8 caracteres" /></label>
        <div className="form-grid">
          <label>Perfil<select name="role" required defaultValue="Supervisor"><option value="Supervisor">Supervisor</option><option value="Assistente de RH">Assistente de RH</option><option value="Visualizador">Visualizador</option><option value="Administrador Geral">Administrador Geral</option></select></label>
          <label>Casa<select name="house" defaultValue=""><option value="">Todas as casas</option><option value="ANA">ANA</option><option value="PGM">PGM</option><option value="STM">STM</option><option value="TAI">TAI</option></select></label>
        </div>
        <div className="modal-actions"><button type="button" onClick={() => setShowUserForm(false)}>Cancelar</button><button className="admin-primary" type="submit">Criar usuário</button></div>
      </form></div></div>}
    </main>
  );
}

function Dashboard({ onLogout, house, assistantRh = false, viewer = false }: { onLogout: () => void; house?: HouseAccess; assistantRh?: boolean; viewer?: boolean }) {
  const [active, setActive] = useState("Onboarding");
  const [selectedSprint, setSelectedSprint] = useState(1);
  const [unit, setUnit] = useState("Todas as unidades");
  const [search, setSearch] = useState("");
  const [trainingSearch, setTrainingSearch] = useState("");
  const [trainingTypeFilter, setTrainingTypeFilter] = useState<"Todos" | "CNHi" | "Prático" | "Parceiro" | "Comportamental">("Todos");
  const [profileSearch, setProfileSearch] = useState("");
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string | null>(null);
  const [professionalProfile, setProfessionalProfile] = useState<ProfessionalProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [validationTarget, setValidationTarget] = useState<Training | null>(null);
  const [evidenceType, setEvidenceType] = useState<"OS" | "NAO_SE_APLICA">("OS");
  const [dashboardNotice, setDashboardNotice] = useState("");
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [validationBusy, setValidationBusy] = useState(false);
  const [scheduleItems, setScheduleItems] = useState<PendingScheduleItem[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleSearch, setScheduleSearch] = useState("");
  const [scheduleType, setScheduleType] = useState("Todos");
  const [scheduleStatus, setScheduleStatus] = useState("Todos");
  const [schedulePeriod, setSchedulePeriod] = useState("Mês");
  const [scheduleMonth, setScheduleMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [scheduleProfessional, setScheduleProfessional] = useState("");
  const [scheduleTraining, setScheduleTraining] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleHistory, setScheduleHistory] = useState<ScheduleHistoryItem[]>([]);
  const [scheduleBusy, setScheduleBusy] = useState(false);
  const [bulkDates, setBulkDates] = useState<Record<string, string>>({});
  const [onboarding, setOnboarding] = useState<OnboardingItem[]>([]);
  const [onboardingHouse, setOnboardingHouse] = useState(house || "ALL");
  const [onboardingStatus, setOnboardingStatus] = useState<"ATIVOS" | "INATIVOS">("ATIVOS");
  const [schedulePersonFilter, setSchedulePersonFilter] = useState("");
  const [scheduleEditDates, setScheduleEditDates] = useState<Record<string, string>>({});
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [assessmentHistory, setAssessmentHistory] = useState<AssessmentHistory[]>([]);
  const [assessmentHouse, setAssessmentHouse] = useState(house || "ALL");
  const [assessmentProfessional, setAssessmentProfessional] = useState("");
  const [assessmentDrafts, setAssessmentDrafts] = useState<Record<string, Partial<AssessmentRecord>>>({});
  const [assessmentBusy, setAssessmentBusy] = useState(false);
  const [behavioralProfessionalId, setBehavioralProfessionalId] = useState("");
  const [behavioralDate, setBehavioralDate] = useState("");
  const [behavioralBusy, setBehavioralBusy] = useState(false);
  const assessmentKey = (professionalId: string, sprint: number) => `${professionalId}::${sprint}`;
  const [academyFile, setAcademyFile] = useState<File | null>(null);
  const [academyPreview, setAcademyPreview] = useState<AcademyPreview | null>(null);
  const [academyRows, setAcademyRows] = useState<AcademyRow[]>([]);
  const [importHistory, setImportHistory] = useState<ImportHistory[]>([]);
  const [selectedImportHistory, setSelectedImportHistory] = useState<ImportHistory | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [dashboardPeople, setDashboardPeople] = useState<ManagedProfessional[]>(
    people.map((person, index) => ({
      ...person,
      id: `seed-prof-${index + 1}`,
      active: !person.name.toLowerCase().includes("desligado"),
    }))
  );
  const houseUnit = house ? ({ ANA: "Ananindeua", PGM: "Paragominas", STM: "Santarém", TAI: "Tailândia" } as const)[house] : null;
  const notificationRole = assistantRh ? "rh" : house ? "house" : "supervisor";
  const notificationViewerKey = assistantRh ? "rh" : house ? `house-${house}` : "supervisor";

  async function loadNotifications() {
    try {
      const response = await fetch(`/api/notifications?role=${notificationRole}&house=${house || ""}&viewerKey=${notificationViewerKey}`);
      if (response.ok) setNotifications((await response.json()).notifications || []);
    } catch { /* Mantém o portal disponível se os avisos estiverem temporariamente indisponíveis. */ }
  }

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);
    return () => window.clearInterval(timer);
  }, [notificationRole, notificationViewerKey, house]);

  async function readNotification(item: PortalNotification) {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ viewerKey: notificationViewerKey, notificationId: item.id }) });
    setNotifications((current) => current.map((notice) => notice.id === item.id ? { ...notice, is_read: 1 } : notice));
    setNotificationsOpen(false);
    if (item.target_module) setActive(item.target_module);
    if (item.professional_id) setSelectedProfessionalId(item.professional_id);
  }

  async function readAllNotifications() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ viewerKey: notificationViewerKey, all: true }) });
    setNotifications((current) => current.map((notice) => ({ ...notice, is_read: 1 })));
  }

  useEffect(() => {
    fetch("/api/professionals")
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        // O banco pode estar conectado, mas ainda sem profissionais importados.
        // Nesse caso, preserva a mesma base já exibida ao Administrador Geral
        // em vez de substituir o painel de RH/Supervisor por uma lista vazia.
        if (data.professionals?.length) setDashboardPeople(data.professionals);
      })
      .catch(() => undefined);
  }, []);

  const allowedPeople = useMemo(() => dashboardPeople.filter((person) =>
    person.active && (!house || person.house === house)
  ), [dashboardPeople, house]);

  useEffect(() => {
    if (active !== "Cronograma" || !allowedPeople.length) return;
    let cancelled = false;
    setScheduleLoading(true);
    Promise.all([
      Promise.all(allowedPeople.map(async (person) => {
        const response = await fetch(`/api/professional-profile?id=${encodeURIComponent(person.id)}&house=${house || "ALL"}`);
        if (!response.ok) return [];
        const profile = await response.json() as ProfessionalProfile;
        const approved = new Set((profile.progress || []).filter((item) => item.status === "APROVADO").map((item) => item.training_code));
        const practical = new Set((profile.practicalValidations || []).map((item) => item.training_code));
        return trainingCatalog
          .filter((training) => training.sprint <= person.sprint)
          .map((training): PendingScheduleItem => ({
            professionalId: person.id,
            professional: person.name,
            unit: person.unit,
            sprint: person.sprint,
            code: training.code,
            training: training.name,
            type: training.type === "Prático" ? "Prático" : "CNHi",
            completed: training.type === "Prático" ? practical.has(training.code) : approved.has(training.code),
            plannedDate: null,
          }));
      })),
      fetch(`/api/training-schedules?house=${house || "ALL"}`).then((response) => response.ok ? response.json() : { schedules: [], history: [] }),
    ])
      .then(([rows, scheduling]) => {
        if (cancelled) return;
        const saved = new Map((scheduling.schedules || []).map((item: {
          id: string; professional_id: string; training_code: string; planned_date: string; updated_by: string; updated_at: string;
        }) => [`${item.professional_id}::${item.training_code}`, item]));
        setScheduleItems(rows.flat().map((item) => {
          const entry = saved.get(`${item.professionalId}::${item.code}`);
          return entry ? { ...item, scheduleId: entry.id, plannedDate: entry.planned_date, updatedBy: entry.updated_by, updatedAt: entry.updated_at } : item;
        }).filter((item) => !item.completed || Boolean(item.plannedDate)));
        setScheduleHistory(scheduling.history || []);
      })
      .catch(() => { if (!cancelled) setDashboardNotice("Não foi possível carregar o cronograma."); })
      .finally(() => { if (!cancelled) setScheduleLoading(false); });
    return () => { cancelled = true; };
  }, [active, allowedPeople, house]);

  const selectedScheduleOptions = useMemo(() =>
    scheduleItems.filter((item) => item.professionalId === scheduleProfessional && !item.completed),
    [scheduleItems, scheduleProfessional]);

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (assistantRh || !house) {
      setDashboardNotice("Este perfil possui acesso somente para visualização do cronograma.");
      return;
    }
    const target = scheduleItems.find((item) =>
      item.professionalId === scheduleProfessional && item.code === scheduleTraining);
    if (!target || !scheduleDate) return;
    setScheduleBusy(true);
    try {
      const response = await fetch("/api/training-schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          professionalId: target.professionalId,
          trainingCode: target.code,
          plannedDate: scheduleDate,
          actorRole: "house",
          actorName: `Unidade ${house}`,
          house,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice("Treinamento incluído no cronograma com sucesso.");
      setScheduleProfessional("");
      setScheduleTraining("");
      setScheduleDate("");
      setActive("Visão geral");
      setTimeout(() => setActive("Cronograma"), 0);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível salvar a programação.");
    } finally {
      setScheduleBusy(false);
    }
  }

  async function saveBulkSchedule() {
    if (!house) return;
    const entries = Object.entries(bulkDates).filter(([, date]) => date).map(([key, plannedDate]) => {
      const [professionalId, trainingCode] = key.split("::");
      return { professionalId, trainingCode, plannedDate };
    });
    if (!entries.length) { setDashboardNotice("Informe a data de ao menos uma atividade."); return; }
    setScheduleBusy(true);
    try {
      const response = await fetch("/api/training-schedules", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, actorRole: "house", actorName: `Unidade ${house}`, house }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice(`${data.created} atividade(s) incluída(s) no cronograma.`);
      setBulkDates({});
      setActive("Visão geral");
      setTimeout(() => setActive("Cronograma"), 0);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível salvar o cronograma.");
    } finally { setScheduleBusy(false); }
  }

  useEffect(() => {
    if (!["Onboarding", "Cronograma", "Avaliação", "Atualização CNHi"].includes(active)) return;
    if (active === "Onboarding") {
      fetch(`/api/onboarding?house=${house || onboardingHouse}`).then((r) => r.json()).then((d) => setOnboarding(d.onboarding || [])).catch(() => undefined);
    } else if (active === "Cronograma") {
      fetch(`/api/onboarding?house=${house || "ALL"}`).then((r) => r.json()).then((d) => setOnboarding(d.onboarding || [])).catch(() => undefined);
    } else if (active === "Avaliação") {
      fetch(`/api/assessment-records?house=${house || assessmentHouse}`).then((r) => r.json()).then((d) => {
        setAssessments(d.records || []); setAssessmentHistory(d.history || []);
      }).catch(() => undefined);
    } else if (assistantRh) {
      fetch("/api/academy-import").then((r) => r.json()).then((d) => setImportHistory(d.history || [])).catch(() => undefined);
    }
  }, [active, assistantRh, house, onboardingHouse, assessmentHouse]);

  async function updateOnboarding(item: OnboardingItem, document: "tna" | "term", status: string) {
    await fetch("/api/onboarding", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ professionalId: item.id, document, status, updatedBy: "Assistente de RH" }),
    });
    setOnboarding((current) => current.map((row) => row.id === item.id
      ? { ...row, [document === "tna" ? "tna_status" : "term_status"]: status } : row));
    setDashboardNotice("Documento de onboarding atualizado.");
  }

  async function saveAssessment(
    record: AssessmentRecord,
    scoreFields: Array<"tna_score" | "technical_score" | "behavioral_score" | "practical_score"> =
      ["technical_score", "behavioral_score", "practical_score"],
    draftKey = assessmentKey(record.professional_id, record.sprint),
  ) {
    if (!assistantRh) return;
    const draft = assessmentDrafts[draftKey] || {};
    const scores = Object.fromEntries(scoreFields.map((field) => [field, draft[field] ?? record[field]]));
    setAssessmentBusy(true);
    try {
      const response = await fetch("/api/assessment-records", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalId: record.professional_id, sprint: record.sprint, scores, actorRole: "rh", changedBy: "Assistente de RH" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice(`Avaliação salva com ${data.changes} alteração(ões) registrada(s).`);
      const refreshed = await fetch(`/api/assessment-records?house=${assessmentHouse}`).then((r) => r.json());
      setAssessments(refreshed.records || []); setAssessmentHistory(refreshed.history || []);
      setAssessmentDrafts((current) => { const next = { ...current }; delete next[draftKey]; return next; });
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível salvar a avaliação.");
    } finally { setAssessmentBusy(false); }
  }

  async function editSchedule(item: PendingScheduleItem) {
    if (!house || !item.scheduleId) return;
    const plannedDate = scheduleEditDates[item.scheduleId];
    if (!plannedDate) { setDashboardNotice("Informe a nova data do cronograma."); return; }
    setScheduleBusy(true);
    try {
      const response = await fetch("/api/training-schedules", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId: item.scheduleId, plannedDate, actorRole: "house", actorName: `Unidade ${house}`, house }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice(data.changed ? "Data alterada e registrada no histórico." : "A data informada já estava no cronograma.");
      setActive("Visão geral"); setTimeout(() => setActive("Cronograma"), 0);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível editar o cronograma.");
    } finally { setScheduleBusy(false); }
  }

  async function validateRhAcademyFile() {
    if (!academyFile) return;
    setImportBusy(true);
    const form = new FormData(); form.append("file", academyFile);
    try {
      const response = await fetch("/api/academy-import", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setAcademyPreview(data.preview); setAcademyRows(data.rows);
    } catch (error) { setDashboardNotice(error instanceof Error ? error.message : "Não foi possível validar a planilha."); }
    finally { setImportBusy(false); }
  }

  async function applyRhAcademyImport() {
    if (!academyPreview || !academyRows.length) return;
    setImportBusy(true);
    try {
      const response = await fetch("/api/academy-import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: academyPreview.filename, importedBy: "Assistente de RH", rows: academyRows, unmatched: academyPreview.unmatched }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice(`Base atualizada: ${data.summary.inserted} inseridos e ${data.summary.updated} alterados.`);
      setAcademyFile(null); setAcademyPreview(null); setAcademyRows([]);
      const history = await fetch("/api/academy-import").then((r) => r.json());
      setImportHistory(history.history || []);
    } catch (error) { setDashboardNotice(error instanceof Error ? error.message : "Não foi possível atualizar a base."); }
    finally { setImportBusy(false); }
  }

  const renderOnboarding = () => (
    <>
      <div className="page-heading"><div><p className="eyebrow">Entrada no programa</p><h1>Onboarding</h1><p>Controle de TNA e Termo de Compromisso dos novos profissionais.</p></div>
        {!house && <label className="filter-label">Casa<select value={onboardingHouse} onChange={(e) => setOnboardingHouse(e.target.value)}><option value="ALL">Todas as casas</option><option value="ANA">Ananindeua</option><option value="PGM">Paragominas</option><option value="STM">Santarém</option><option value="TAI">Tailândia</option></select></label>}
      </div>
      <div className="segmented onboarding-status-tabs">
        <button className={onboardingStatus === "ATIVOS" ? "active" : ""} onClick={() => setOnboardingStatus("ATIVOS")}>Profissionais ativos</button>
        <button className={onboardingStatus === "INATIVOS" ? "active" : ""} onClick={() => setOnboardingStatus("INATIVOS")}>Profissionais inativos</button>
      </div>
      <section className="panel admin-table-panel">
        <div className="panel-title"><div><h2>Documentos obrigatórios</h2><p>Profissionais já cadastrados foram considerados regularizados. Novos profissionais só seguem após os dois documentos.</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Casa</th><th>TNA</th><th>Termo</th><th>Situação</th></tr></thead><tbody>
          {onboarding.filter((item) => onboardingStatus === "ATIVOS" ? item.active : !item.active).map((item) => {
            const ready = item.tna_status === "REGULARIZADO" && item.term_status === "REGULARIZADO";
            return <tr key={item.id}><td><strong>{item.name}</strong><small className="table-subtitle">{item.unit}</small></td><td><span className="house-chip">{item.house}</span></td>
              <td>{assistantRh ? <select value={item.tna_status} onChange={(e) => updateOnboarding(item, "tna", e.target.value)}><option value="PENDENTE">Pendente</option><option value="REGULARIZADO">Regularizado</option></select> : <span className={`status ${item.tna_status === "REGULARIZADO" ? "success" : "danger"}`}>{item.tna_status === "REGULARIZADO" ? "Regularizado" : "Pendente"}</span>}</td>
              <td>{assistantRh ? <select value={item.term_status} onChange={(e) => updateOnboarding(item, "term", e.target.value)}><option value="PENDENTE">Pendente</option><option value="REGULARIZADO">Regularizado</option></select> : <span className={`status ${item.term_status === "REGULARIZADO" ? "success" : "danger"}`}>{item.term_status === "REGULARIZADO" ? "Regularizado" : "Pendente"}</span>}</td>
              <td><span className={`status ${ready ? "success" : "danger"}`}>{ready ? "Apto para iniciar" : "Bloqueado"}</span></td></tr>;
          })}
          {!onboarding.some((item) => onboardingStatus === "ATIVOS" ? item.active : !item.active) && <tr><td colSpan={5}><div className="schedule-empty">Nenhum profissional {onboardingStatus === "ATIVOS" ? "ativo" : "inativo"} encontrado neste filtro.</div></td></tr>}
        </tbody></table></div>
      </section>
    </>
  );

  const renderAssessments = () => {
    const labels: Record<string, string> = {
      tna_score: "TNA", technical_score: "Avaliação técnica",
      behavioral_score: "Avaliação comportamental", practical_score: "Avaliação prática",
    };
    const assessmentProfessionals = Array.from(new Map(assessments.map((record) => [
      record.professional_id,
      { id: record.professional_id, name: record.professional_name, house: record.house, unit: record.unit },
    ])).values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    const selectedAssessmentProfessional = assessmentProfessionals.find((person) => person.id === assessmentProfessional);
    const selectedAssessments = assessments
      .filter((record) => record.professional_id === assessmentProfessional)
      .sort((a, b) => a.sprint - b.sprint);
    const tnaRecord = selectedAssessments.find((record) => record.sprint === 1);
    const tnaDraftKey = assessmentProfessional ? `${assessmentProfessional}::tna` : "";
    const selectedAssessmentHistory = assessmentHistory.filter((entry) => entry.professional_id === assessmentProfessional);
    const hasSprintScores = (record: AssessmentRecord) =>
      record.technical_score !== null || record.behavioral_score !== null || record.practical_score !== null;
    return <>
      <div className="page-heading"><div><p className="eyebrow">Desempenho individual</p><h1>Avaliação</h1><p>Selecione um profissional para consultar as notas e o histórico individual.</p></div>
        <div className="assessment-filters">
          {!house && <label className="filter-label">Casa<select value={assessmentHouse} onChange={(e) => { setAssessmentHouse(e.target.value); setAssessmentProfessional(""); }}><option value="ALL">Todas as casas</option><option value="ANA">Ananindeua</option><option value="PGM">Paragominas</option><option value="STM">Santarém</option><option value="TAI">Tailândia</option></select></label>}
          <label className="filter-label">Profissional<select value={assessmentProfessional} onChange={(e) => setAssessmentProfessional(e.target.value)}><option value="">Selecione um profissional</option>{assessmentProfessionals.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        </div>
      </div>
      {selectedAssessmentProfessional && <section className="assessment-professional-card">
        <div className="assessment-professional-avatar">{selectedAssessmentProfessional.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</div>
        <div><small>Profissional selecionado</small><h2>{selectedAssessmentProfessional.name}</h2><p>{selectedAssessmentProfessional.unit} · {selectedAssessmentProfessional.house}</p></div>
        <span>6 Sprints</span>
      </section>}
      <section className="panel admin-table-panel">
        <div className="panel-title"><div><h2>TNA do profissional</h2><p>A TNA é realizada e registrada uma única vez em todo o programa, com nota percentual.</p></div><span className="database-badge">Avaliação única</span></div>
        {!selectedAssessmentProfessional ? <div className="assessment-empty">Selecione um profissional acima para visualizar a TNA.</div> :
          tnaRecord && <div className="assessment-single-score">
            <div><strong>TNA (%)</strong><small>Esta nota vale para todos os Sprints e é exibida em percentual.</small></div>
            {assistantRh
              ? <div className="percentage-input"><input className="score-input" type="number" min="0" max="100" step="0.1" placeholder="0 a 100" value={String(assessmentDrafts[tnaDraftKey]?.tna_score ?? tnaRecord.tna_score ?? "")} onChange={(e) => setAssessmentDrafts((current) => ({ ...current, [tnaDraftKey]: { tna_score: e.target.value === "" ? null : Number(e.target.value) } }))} aria-label={`TNA percentual de ${tnaRecord.professional_name}`} /><span>%</span></div>
              : <strong>{tnaRecord.tna_score === null ? "—" : `${tnaRecord.tna_score}%`}</strong>}
            {assistantRh && <button className="admin-primary" disabled={assessmentBusy || !assessmentDrafts[tnaDraftKey]} onClick={() => saveAssessment(tnaRecord, ["tna_score"], tnaDraftKey)}>{tnaRecord.tna_score === null ? "Salvar nota da TNA" : "Salvar edição da TNA"}</button>}
          </div>}
      </section>
      <section className="panel admin-table-panel">
        <div className="panel-title"><div><h2>Avaliações por Sprint</h2><p>{assistantRh ? "Preencha as três notas percentuais de cada Sprint. Toda edição fica registrada." : "Consulta das notas percentuais preenchidas pela Assistente de RH."}</p></div><span className="database-badge">{assistantRh ? "Edição pelo RH" : "Somente visualização"}</span></div>
        {!selectedAssessmentProfessional ? <div className="assessment-empty">Selecione um profissional acima para visualizar as avaliações dos Sprints 1 a 6.</div> :
          <div className="table-wrap"><table><thead><tr><th>Sprint</th><th>Técnica</th><th>Comportamental</th><th>Prática</th><th>Última atualização</th>{assistantRh && <th>Ação</th>}</tr></thead><tbody>
            {selectedAssessments.map((record) => {
              const key = assessmentKey(record.professional_id, record.sprint);
              return <tr key={key}>
                <td><span className="sprint-chip">Sprint {record.sprint}</span></td>
                {(["technical_score", "behavioral_score", "practical_score"] as const).map((field) => <td key={field}>{assistantRh
                  ? <div className="percentage-input"><input className="score-input" type="number" min="0" max="100" step="0.1" placeholder="0 a 100" value={String(assessmentDrafts[key]?.[field] ?? record[field] ?? "")} onChange={(e) => setAssessmentDrafts((current) => ({ ...current, [key]: { ...(current[key] || {}), [field]: e.target.value === "" ? null : Number(e.target.value) } }))} aria-label={`${labels[field]} percentual de ${record.professional_name} no Sprint ${record.sprint}`} /><span>%</span></div>
                  : <strong>{record[field] === null ? "—" : `${record[field]}%`}</strong>}</td>)}
                <td>{record.updated_at ? new Date(record.updated_at).toLocaleString("pt-BR") : "Ainda não preenchida"}{record.updated_by && <small className="table-subtitle">por {record.updated_by}</small>}</td>
                {assistantRh && <td><button className="admin-primary" disabled={assessmentBusy || !assessmentDrafts[key]} onClick={() => saveAssessment(record)}>{hasSprintScores(record) ? "Salvar edição" : "Salvar notas"}</button></td>}
              </tr>;
            })}
          </tbody></table></div>}
      </section>
      <section className="panel history-panel"><div className="panel-title"><div><h2>Histórico de avaliações</h2><p>Registro permanente de cada nota salva ou editada, com os valores anterior e novo.</p></div><span className="database-badge">{selectedAssessmentHistory.length} registros</span></div>
        <div className="table-wrap"><table><thead><tr><th>Ação</th><th>Sprint</th><th>Campo</th><th>Valor anterior</th><th>Novo valor</th><th>Responsável</th><th>Data e hora</th></tr></thead><tbody>
          {selectedAssessmentHistory.map((entry) => <tr key={entry.id}><td><span className={`status ${entry.previous_value === null ? "success" : ""}`}>{entry.previous_value === null ? "Cadastro" : "Edição"}</span></td><td>{entry.field_name === "tna_score" ? <span className="database-badge">Programa</span> : <span className="sprint-chip">Sprint {entry.sprint}</span>}</td><td>{labels[entry.field_name] || entry.field_name}</td><td>{entry.previous_value === null ? "—" : `${entry.previous_value}%`}</td><td>{entry.new_value === null ? "—" : `${entry.new_value}%`}</td><td>{entry.changed_by}</td><td>{new Date(entry.changed_at).toLocaleString("pt-BR")}</td></tr>)}
          {!selectedAssessmentProfessional && <tr><td colSpan={7}><div className="schedule-empty">Selecione um profissional para visualizar o histórico.</div></td></tr>}
          {selectedAssessmentProfessional && !selectedAssessmentHistory.length && <tr><td colSpan={7}><div className="schedule-empty">Nenhuma avaliação deste profissional foi alterada até o momento.</div></td></tr>}
        </tbody></table></div>
      </section>
    </>;
  };

  const renderRhImport = () => (
    <>
      <div className="page-heading"><div><p className="eyebrow">Integração de dados</p><h1>Atualização CNHi Academy</h1><p>Importe a planilha, confira as alterações e confirme a atualização da base.</p></div></div>
      <section className="panel import-panel">
        <label className="upload-zone"><span className="upload-icon">⇧</span><strong>{academyFile?.name || "Selecionar planilha da CNHi Academy"}</strong><small>Excel ou CSV · até 15 MB</small><input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => { setAcademyFile(e.target.files?.[0] || null); setAcademyPreview(null); }} /></label>
        <div className="import-actions"><button className="admin-primary" disabled={!academyFile || importBusy} onClick={validateRhAcademyFile}>Validar planilha</button></div>
      </section>
      {academyPreview && <section className="panel preview-panel"><div className="preview-metrics">
        <article className="inserted"><small>Inseridos</small><strong>{academyPreview.insertedRows}</strong></article><article className="updated"><small>Alterados</small><strong>{academyPreview.updatedRows}</strong></article><article className="unchanged"><small>Sem alteração</small><strong>{academyPreview.unchangedRows}</strong></article><article className="errors"><small>Erros</small><strong>{academyPreview.errorRows}</strong></article>
      </div><div className="confirm-bar"><div><strong>Confirmar atualização?</strong><span>Nada será gravado antes da confirmação.</span></div><button className="admin-primary" disabled={importBusy} onClick={applyRhAcademyImport}>Confirmar atualização</button></div></section>}
      <section className="panel history-panel"><div className="panel-title"><div><h2>Histórico</h2><p>Importações realizadas pela Assistente de RH</p></div></div><div className="table-wrap"><table><thead><tr><th>Data e hora</th><th>Arquivo</th><th>Responsável</th><th>Inseridos</th><th>Alterados</th><th>Mantidos</th><th>Erros</th><th>Status</th><th></th></tr></thead><tbody>
        {importHistory.map((item) => <tr key={item.id}><td>{new Date(item.created_at).toLocaleString("pt-BR")}</td><td><strong>{item.filename}</strong></td><td>{item.imported_by}</td><td>{item.inserted_rows || 0}</td><td>{item.updated_rows || 0}</td><td>{item.unchanged_rows || 0}</td><td>{item.error_rows || 0}</td><td><span className="status success">Aplicada</span></td><td><button className="outline-button import-detail-button" onClick={() => setSelectedImportHistory(item)}>Ver detalhes</button></td></tr>)}
      </tbody></table></div></section>
      {selectedImportHistory && <div className="modal-backdrop"><div className="modal import-detail-modal"><div className="modal-head"><div><p>Detalhes da importação</p><h2>{selectedImportHistory.filename}</h2></div><button onClick={() => setSelectedImportHistory(null)}>×</button></div><div className="import-detail-body">
        <div className="import-detail-meta"><span><small>Realizada em</small><strong>{new Date(selectedImportHistory.created_at).toLocaleString("pt-BR")}</strong></span><span><small>Responsável</small><strong>{selectedImportHistory.imported_by}</strong></span></div>
        <div className="preview-metrics import-detail-metrics"><article className="inserted"><small>Inseridos</small><strong>{selectedImportHistory.inserted_rows || 0}</strong></article><article className="updated"><small>Alterados</small><strong>{selectedImportHistory.updated_rows || 0}</strong></article><article className="unchanged"><small>Mantidos</small><strong>{selectedImportHistory.unchanged_rows || 0}</strong></article><article className="errors"><small>Erros</small><strong>{selectedImportHistory.error_rows || 0}</strong></article></div>
        <div className="import-change-list"><div className="import-change-head"><h3>O que mudou</h3><span>{selectedImportHistory.details?.length || 0} registros detalhados</span></div>
          {selectedImportHistory.details?.length ? <div className="table-wrap"><table><thead><tr><th>Tipo</th><th>Profissional</th><th>Treinamento</th><th>Anterior</th><th>Novo</th></tr></thead><tbody>{selectedImportHistory.details.map((detail, index) => <tr key={`${detail.professionalName}-${detail.trainingCode}-${index}`}><td><span className={`import-change-type ${detail.changeType}`}>{detail.changeType === "inserted" ? "Inserido" : "Alterado"}</span></td><td><strong>{detail.professionalName}</strong><small className="table-subtitle">Sprint {detail.sprint}</small></td><td><strong>{detail.trainingName}</strong><small className="table-subtitle">{detail.trainingCode}</small></td><td>{detail.previousCompletedAt ? new Date(detail.previousCompletedAt).toLocaleDateString("pt-BR") : detail.previousStatus || "—"}</td><td>{detail.newCompletedAt ? new Date(detail.newCompletedAt).toLocaleDateString("pt-BR") : detail.newStatus}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>i</span><p>Esta importação é anterior ao detalhamento por linha. Os totais acima foram preservados, mas os nomes dos registros alterados não estavam armazenados.</p></div>}
        </div>
        <div className="import-change-list"><div className="import-change-head"><h3>Avaliações documentais</h3><span>{selectedImportHistory.document_details?.length || 0}</span></div>{selectedImportHistory.document_details?.length ? <div className="table-wrap"><table><thead><tr><th>Tipo</th><th>Profissional</th><th>Sprint</th><th>Avaliação</th></tr></thead><tbody>{selectedImportHistory.document_details.map((detail, index) => <tr key={`${detail.professionalName}-${detail.evaluationType}-${index}`}><td><span className={`import-change-type ${detail.changeType}`}>{detail.changeType === "inserted" ? "Inserida" : "Alterada"}</span></td><td><strong>{detail.professionalName}</strong></td><td>Sprint {detail.sprint}</td><td>{detail.evaluationType}{detail.filename ? ` · ${detail.filename}` : ""}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>✓</span><p>Nenhuma avaliação documental foi alterada pela importação.</p></div>}</div>
        <div className="import-change-list"><div className="import-change-head"><h3>Mudanças de Sprint</h3><span>{selectedImportHistory.sprint_changes?.length || 0}</span></div>{selectedImportHistory.sprint_changes?.length ? <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Anterior</th><th>Novo</th></tr></thead><tbody>{selectedImportHistory.sprint_changes.map((change, index) => <tr key={`${change.professionalName}-${index}`}><td><strong>{change.professionalName}</strong></td><td>Sprint {change.previousSprint}</td><td>Sprint {change.newSprint}</td></tr>)}</tbody></table></div> : <div className="import-detail-empty"><span>✓</span><p>Nenhum profissional mudou de Sprint com esta importação.</p></div>}</div>
        {Boolean(selectedImportHistory.unmatched_names?.length) && <div className="import-unmatched"><strong>Nomes não identificados</strong><p>{selectedImportHistory.unmatched_names?.join(" · ")}</p></div>}
      </div></div></div>}
    </>
  );

  async function validateBehavioralTraining(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const professional = allowedPeople.find((person) => person.id === behavioralProfessionalId);
    const training = behavioralTrainings.find((item) => item.sprint === professional?.sprint);
    if (!professional || !training || !behavioralDate) return;
    setBehavioralBusy(true);
    try {
      const response = await fetch("/api/manual-training-completions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalId: professional.id, trainingCode: training.code, completedAt: behavioralDate, changedBy: "Assistente de RH" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const [profileResponse, professionalsResponse] = await Promise.all([
        fetch(`/api/professional-profile?id=${encodeURIComponent(professional.id)}&house=ALL`),
        fetch("/api/professionals"),
      ]);
      setProfessionalProfile(await profileResponse.json());
      setDashboardPeople((await professionalsResponse.json()).professionals || dashboardPeople);
      setBehavioralDate("");
      setDashboardNotice(`${training.name} validado para ${professional.name}.`);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível validar o treinamento comportamental.");
    } finally { setBehavioralBusy(false); }
  }

  const renderBehavioral = () => {
    const professional = allowedPeople.find((person) => person.id === behavioralProfessionalId);
    const training = behavioralTrainings.find((item) => item.sprint === professional?.sprint);
    const matchingProfile = professionalProfile?.professional.id === professional?.id ? professionalProfile : null;
    const completion = matchingProfile?.progress.find((item) => item.training_code === training?.code && item.status === "APROVADO");
    const completedBehavioralCodes = new Set((matchingProfile?.progress || []).filter((item) => item.status === "APROVADO").map((item) => item.training_code));
    return <>
      <div className="page-heading behavioral-heading"><div><p className="eyebrow">Desenvolvimento humano</p><h1>Comportamental</h1><p>Registre e acompanhe o objetivo comportamental do Sprint atual de cada profissional.</p></div><span className="database-badge">◆ Gestão pela Assistente de RH</span></div>
      <section className="behavioral-summary">
        <article><span>♟</span><div><small>Profissional selecionado</small><strong>{professional?.name || "Nenhum profissional"}</strong><p>{professional ? `${professional.unit} · ${professional.house}` : "Selecione abaixo para começar"}</p></div></article>
        <article><span>◎</span><div><small>Etapa atual</small><strong>{professional ? `Sprint ${professional.sprint}` : "—"}</strong><p>{professional ? sprintMeta[professional.sprint - 1]?.label : "Sprint não selecionado"}</p></div></article>
        <article className={completion ? "complete" : ""}><span>{completion ? "✓" : "◷"}</span><div><small>Situação</small><strong>{completion ? "Concluído" : professional ? "Aguardando validação" : "—"}</strong><p>{completion?.completed_at ? new Date(completion.completed_at).toLocaleDateString("pt-BR") : "Data ainda não confirmada"}</p></div></article>
      </section>
      <section className="behavioral-workspace">
        <article className="panel behavioral-form-card">
          <div className="panel-title"><div><h2>Registrar realização</h2><p>Selecione o profissional e informe quando o treinamento foi realizado.</p></div><span className="behavioral-step">1</span></div>
          <form className="behavioral-form" onSubmit={validateBehavioralTraining}>
            <label>Profissional<select required value={behavioralProfessionalId} onChange={(event) => { setBehavioralProfessionalId(event.target.value); setSelectedProfessionalId(event.target.value || null); setBehavioralDate(""); }}><option value="">Selecione um profissional</option>{allowedPeople.map((person) => <option key={person.id} value={person.id}>{person.name} · {person.unit}</option>)}</select></label>
            <div className="behavioral-form-row"><label>Sprint atual<input readOnly value={professional ? `Sprint ${professional.sprint}` : "—"} /></label><label>Data de realização<input required type="date" max={new Date().toISOString().slice(0, 10)} value={completion?.completed_at ? completion.completed_at.slice(0, 10) : behavioralDate} disabled={!professional || profileLoading || !matchingProfile || Boolean(completion)} onChange={(event) => setBehavioralDate(event.target.value)} /></label></div>
            <div className="behavioral-form-note"><span>i</span><p>A validação confirma a realização do objetivo do Sprint atual e fica preservada no histórico do profissional.</p></div>
            <button className="admin-primary behavioral-submit" disabled={!professional || !matchingProfile || profileLoading || !behavioralDate || behavioralBusy || Boolean(completion)} type="submit">{behavioralBusy ? "Validando..." : completion ? "✓ Treinamento já validado" : "✓ Validar realização"}</button>
          </form>
        </article>
        <article className={`panel behavioral-objective-card ${completion ? "complete" : ""}`}>
          <div className="panel-title"><div><h2>Objetivo atual</h2><p>Treinamento correspondente ao Sprint do profissional.</p></div><span className="behavioral-step">2</span></div>
          {professional && training ? <div className="behavioral-objective-content"><span className="behavioral-objective-icon">{completion ? "✓" : "◆"}</span><small>Sprint {professional.sprint} · {training.code}</small><h3>{training.name}</h3><p>{profileLoading ? "Consultando histórico..." : completion?.completed_at ? `Realizado em ${new Date(completion.completed_at).toLocaleDateString("pt-BR")} e validado pela Assistente de RH.` : "Informe a data ao lado para confirmar a realização deste treinamento."}</p><b>{completion ? "Treinamento concluído" : "Aguardando validação"}</b></div> : <div className="behavioral-empty"><span>◆</span><strong>Objetivo ainda não selecionado</strong><p>Escolha um profissional para carregar automaticamente o treinamento do Sprint atual.</p></div>}
        </article>
      </section>
      <section className="panel behavioral-journey"><div className="panel-title"><div><h2>Trilha comportamental</h2><p>Objetivos previstos do Sprint 1 ao Sprint 6.</p></div><span className="database-badge">6 objetivos</span></div><div className="behavioral-sprint-track">{behavioralTrainings.map((item) => { const done = completedBehavioralCodes.has(item.code); const current = item.sprint === professional?.sprint; return <article key={item.code} className={`${done ? "complete" : ""} ${current ? "current" : ""}`}><span>{done ? "✓" : item.sprint}</span><small>Sprint {item.sprint}</small><strong>{item.name}</strong>{current && <b>Atual</b>}</article>; })}</div></section>
    </>;
  };

  const overallProgress = allowedPeople.length
    ? Math.round(allowedPeople.reduce((sum, person) => sum + person.progress, 0) / allowedPeople.length)
    : 0;
  const sprintEvolution = useMemo(() => Object.fromEntries(sprintMeta.map((sprint) => {
    const values = allowedPeople.map((person) => person.sprintProgress?.[String(sprint.id)] ?? 0);
    return [sprint.id, values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0];
  })), [allowedPeople]);

  const filteredPeople = useMemo(() => allowedPeople.filter((p) =>
    (houseUnit || unit === "Todas as unidades" || p.unit === unit) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  ), [allowedPeople, houseUnit, unit, search]);

  const sprintTrainings = useMemo(() => [...trainingCatalog, ...behavioralTrainings].filter((t) =>
    t.sprint === selectedSprint &&
    (trainingTypeFilter === "Todos" || t.type === trainingTypeFilter) &&
    (t.name.toLowerCase().includes(trainingSearch.toLowerCase()) || t.code.toLowerCase().includes(trainingSearch.toLowerCase()))
  ), [selectedSprint, trainingSearch, trainingTypeFilter]);

  const profilePeople = useMemo(() => allowedPeople.filter((person) =>
    person.name.toLowerCase().includes(profileSearch.toLowerCase())
  ), [allowedPeople, profileSearch]);

  useEffect(() => {
    if (active !== "Profissionais" || selectedProfessionalId || !allowedPeople.length) return;
    queueMicrotask(() => setSelectedProfessionalId(allowedPeople[0].id));
  }, [active, allowedPeople, selectedProfessionalId]);

  useEffect(() => {
    if (!selectedProfessionalId) return;
    queueMicrotask(() => setProfileLoading(true));
    fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=${house || "ALL"}`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => setProfessionalProfile(data))
      .catch(() => {
        const fallback = allowedPeople.find((person) => person.id === selectedProfessionalId);
        setProfessionalProfile(fallback ? { professional: fallback, progress: [], evaluations: [], practicalValidations: [] } : null);
      })
      .finally(() => setProfileLoading(false));
  }, [selectedProfessionalId, house, allowedPeople]);

  async function validatePracticalTraining(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validationTarget || !selectedProfessionalId) return;
    const form = new FormData(event.currentTarget);
    setValidationBusy(true);
    try {
      const response = await fetch("/api/practical-validations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          professionalId: selectedProfessionalId, trainingCode: validationTarget.code,
          house: house || "ALL", evidenceType,
          osNumber: String(form.get("osNumber") || ""),
          justification: String(form.get("justification") || ""),
          validatedBy: house ? `Supervisor ${house}` : "Supervisor de Serviços",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDashboardNotice(data.message);
      setValidationTarget(null);
      const [profileResponse, peopleResponse] = await Promise.all([
        fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=${house || "ALL"}`),
        fetch("/api/professionals"),
      ]);
      setProfessionalProfile(await profileResponse.json());
      setDashboardPeople((await peopleResponse.json()).professionals || dashboardPeople);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível validar o treinamento.");
    } finally { setValidationBusy(false); }
  }

  async function confirmEvaluation(evaluationType: string) {
    if (!selectedProfessionalId) return;
    setValidationBusy(true);
    try {
      const response = await fetch("/api/evaluations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          professionalId: selectedProfessionalId,
          sprint: professionalProfile?.professional.sprint,
          evaluationType,
          status: "OK",
          validatedBy: "Assistente de RH",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const profileResponse = await fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=ALL`);
      setProfessionalProfile(await profileResponse.json());
      const professionalsResponse = await fetch("/api/professionals");
      setDashboardPeople((await professionalsResponse.json()).professionals || dashboardPeople);
      setDashboardNotice("Documento recebido e avaliação confirmada com sucesso.");
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível confirmar a avaliação.");
    } finally {
      setValidationBusy(false);
    }
  }

  async function uploadEvaluationFile(evaluationType: string, file: File) {
    if (!selectedProfessionalId || !professionalProfile?.professional) return;
    const form = new FormData();
    form.append("professionalId", selectedProfessionalId);
    form.append("sprint", String(professionalProfile.professional.sprint));
    form.append("evaluationType", evaluationType);
    form.append("uploadedBy", house ? `Supervisor ${house}` : "Supervisor de Serviços");
    form.append("file", file);
    setValidationBusy(true);
    try {
      const response = await fetch("/api/evaluation-files", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const refreshed = await fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=${house || "ALL"}`);
      setProfessionalProfile(await refreshed.json());
      setDashboardNotice(data.message || "Prova anexada com sucesso.");
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível anexar a prova.");
    } finally { setValidationBusy(false); }
  }

  async function manageEvaluationReplacement(evaluationType: string, action: "request" | "approve") {
    if (!selectedProfessionalId || !professionalProfile?.professional) return;
    setValidationBusy(true);
    try {
      const response = await fetch("/api/evaluation-files", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        professionalId: selectedProfessionalId, sprint: professionalProfile.professional.sprint, evaluationType, action,
      }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const refreshed = await fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=${house || "ALL"}`);
      setProfessionalProfile(await refreshed.json());
      setDashboardNotice(data.message);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível atualizar a solicitação de substituição.");
    } finally { setValidationBusy(false); }
  }

  async function advanceSprint() {
    if (!selectedProfessionalId || !professionalProfile?.professional) return;
    const currentSprint = professionalProfile.professional.sprint;
    if (!window.confirm(`Confirmar o avanço do Sprint ${currentSprint} para o Sprint ${currentSprint + 1}?`)) return;
    setValidationBusy(true);
    try {
      const response = await fetch("/api/sprint-advancements", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalId: selectedProfessionalId, advancedBy: "Assistente de RH" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const [profileResponse, professionalsResponse] = await Promise.all([
        fetch(`/api/professional-profile?id=${encodeURIComponent(selectedProfessionalId)}&house=ALL`),
        fetch("/api/professionals"),
      ]);
      setProfessionalProfile(await profileResponse.json());
      setDashboardPeople((await professionalsResponse.json()).professionals || dashboardPeople);
      setDashboardNotice(`Avanço confirmado: Sprint ${data.previousSprint} → Sprint ${data.newSprint}. Registro salvo na auditoria.`);
    } catch (error) {
      setDashboardNotice(error instanceof Error ? error.message : "Não foi possível avançar o profissional.");
    } finally {
      setValidationBusy(false);
    }
  }

  async function exportOverviewSummary() {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    const summaryRows = [
      { Indicador: "Profissionais vinculados", Valor: allowedPeople.length },
      { Indicador: "Conclusão geral", Valor: `${overallProgress}%` },
      { Indicador: "Em andamento", Valor: allowedPeople.filter((person) => person.status === "Em andamento").length },
      { Indicador: "Aguardando documentação", Valor: allowedPeople.filter((person) => person.status === "Aguardando documentação").length },
    ];
    const detailRows = allowedPeople.map((person) => ({
      Profissional: person.name, Unidade: person.unit, Casa: person.house,
      "Sprint atual": `Sprint ${person.sprint}`, Progresso: `${person.progress}%`, Situação: person.status,
    }));
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    const detailSheet = XLSX.utils.json_to_sheet(detailRows);
    summarySheet["!cols"] = [{ wch: 30 }, { wch: 18 }];
    detailSheet["!cols"] = [{ wch: 38 }, { wch: 18 }, { wch: 10 }, { wch: 15 }, { wch: 12 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Resumo");
    XLSX.utils.book_append_sheet(workbook, detailSheet, "Profissionais");
    XLSX.writeFile(workbook, `Resumo_Chave_do_Saber_${house || "Geral"}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    setDashboardNotice("Resumo da Visão Geral exportado com sucesso.");
  }

  const renderOverview = () => (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Painel do supervisor {house ? `· ${house}` : ""}</p><h1>{houseUnit ? `Visão geral — ${houseUnit}` : "Visão geral da trilha"}</h1><p>Acompanhe a evolução dos profissionais e identifique onde sua equipe precisa de apoio.</p></div>
        <div className="heading-actions">{houseUnit ? <span className="database-badge">{house} · {houseUnit}</span> : <select value={unit} onChange={(e) => setUnit(e.target.value)}><option>Todas as unidades</option><option>Ananindeua</option><option>Paragominas</option><option>Santarém</option><option>Tailândia</option></select>}<button className="outline-button" onClick={exportOverviewSummary}>↓ Exportar resumo</button></div>
      </div>
      <section className="metric-grid">
        <article><span className="metric-icon blue">♟</span><div><p>Profissionais vinculados</p><strong>{allowedPeople.length}</strong><small>{house ? `na casa ${house}` : "com casa identificada"}</small></div></article>
        <article><span className="metric-icon yellow">✓</span><div><p>Conclusão geral</p><strong>{overallProgress}%</strong><small>média calculada da trilha</small></div></article>
        <article><span className="metric-icon green">◷</span><div><p>Em andamento</p><strong>{allowedPeople.filter((person) => person.status === "Em andamento").length}</strong><small>profissionais na trilha</small></div></article>
        <article><span className="metric-icon orange">!</span><div><p>Aguardando documentação</p><strong>{allowedPeople.filter((person) => person.status === "Aguardando documentação").length}</strong><small>avanço bloqueado por documentos</small></div></article>
      </section>
      <section className="content-grid">
        <article className="panel sprint-panel">
          <div className="panel-title"><div><h2>Progresso por sprint</h2><p>Visão consolidada das etapas da formação</p></div><button onClick={() => setActive("Treinamentos")}>Ver treinamentos →</button></div>
          <div className="sprint-list">
            {sprintMeta.map((s) => {
              const total = CNHI_TOTALS_BY_SPRINT[s.id] + PRACTICAL_TOTALS_BY_SPRINT[s.id] + (s.id === 3 ? 10 : 0) + 4;
              const progress = sprintEvolution[s.id] || 0;
              return <button key={s.id} onClick={() => { setSelectedSprint(s.id); setActive("Treinamentos"); }} className="sprint-row">
                <span className="sprint-number">{s.id}</span><span className="sprint-info"><strong>Sprint {s.id} · {s.label}</strong><small>{total} requisitos cadastrados</small></span><span className="bar"><i style={{ width: `${progress}%` }} /></span><b>{progress}%</b><span>›</span>
              </button>;
            })}
          </div>
        </article>
        <article className="panel unit-panel">
          <div className="panel-title"><div><h2>Desempenho por unidade</h2><p>Conclusão média da trilha</p></div></div>
          {["Ananindeua", "Paragominas", "Tailândia", "Santarém"].filter((name) => !houseUnit || name === houseUnit).map((name) => {
            const unitPeople = allowedPeople.filter((person) => person.unit === name);
            const value = unitPeople.length ? Math.round(unitPeople.reduce((sum, person) => sum + person.progress, 0) / unitPeople.length) : 0;
            return <div className="unit-row" key={name}><div><strong>{name}</strong><small>{unitPeople.length} profissionais ativos</small></div><div className="bar"><i style={{ width: `${value}%` }} /></div><b>{value}%</b></div>;
          })}
        </article>
      </section>
      <section className="panel people-panel">
        <div className="panel-title"><div><h2>Acompanhamento dos profissionais</h2><p>Dados iniciais estruturados a partir da base enviada</p></div><div className="search">⌕ <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar profissional..." /></div></div>
        <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Unidade</th><th>Sprint atual</th><th>Progresso</th><th>Situação</th><th></th></tr></thead><tbody>
          {filteredPeople.map((p) => <tr key={p.name}><td><span className="avatar">{p.name.split(" ").slice(0, 2).map(n => n[0]).join("")}</span><strong>{p.name}</strong></td><td>{p.unit}</td><td><span className="sprint-chip">Sprint {p.sprint}</span></td><td><div className="table-progress"><span className="bar"><i style={{ width: `${p.progress}%` }} /></span><b>{p.progress}%</b></div></td><td><span className={`status ${p.status === "Atenção" ? "danger" : p.status === "No prazo" ? "success" : ""}`}>{p.status}</span></td><td><button className="row-action">•••</button></td></tr>)}
        </tbody></table></div>
      </section>
    </>
  );

  const renderSprints = () => (
    <>
      <div className="page-heading"><div><p className="eyebrow">Consulta da trilha de desenvolvimento</p><h1>Treinamentos por Sprint</h1><p>Visualize os treinamentos CNHi, práticos, comportamentais e parceiros previstos em cada etapa do programa.</p></div><div className="heading-actions"><span className="database-badge">Base oficial · {TOTAL_CNHI_TRAININGS + TOTAL_PRACTICAL_TRAININGS + partnerTrainings.length + behavioralTrainings.length} treinamentos</span></div></div>
      <div className="sprint-tabs">{sprintMeta.map(s => <button className={selectedSprint === s.id ? "active" : ""} onClick={() => { setSelectedSprint(s.id); if (s.id !== 3 && trainingTypeFilter === "Parceiro") setTrainingTypeFilter("Todos"); }} key={s.id}><span>{s.id}</span><div>Sprint {s.id}<small>{CNHI_TOTALS_BY_SPRINT[s.id] + PRACTICAL_TOTALS_BY_SPRINT[s.id] + (s.id === 3 ? partnerTrainings.length : 0) + 1} treinamentos</small></div></button>)}</div>
      <section className="panel training-panel">
        <div className="training-head"><div><span className="large-sprint">{selectedSprint}</span><div><p>Sprint {selectedSprint}</p><h2>{sprintMeta[selectedSprint - 1].label}</h2></div></div><div className="search">⌕ <input value={trainingSearch} onChange={(e) => setTrainingSearch(e.target.value)} placeholder="Buscar treinamento ou código..." /></div></div>
        <div className="type-summary" aria-label="Filtrar treinamentos por tipo">
          <button className={trainingTypeFilter === "Todos" ? "active" : ""} onClick={() => setTrainingTypeFilter("Todos")}>Todos<b>{CNHI_TOTALS_BY_SPRINT[selectedSprint] + PRACTICAL_TOTALS_BY_SPRINT[selectedSprint] + (selectedSprint === 3 ? partnerTrainings.length : 0) + 1}</b></button>
          <button className={trainingTypeFilter === "CNHi" ? "active" : ""} onClick={() => setTrainingTypeFilter("CNHi")}><i />CNHi Academy<b>{CNHI_TOTALS_BY_SPRINT[selectedSprint]}</b></button>
          <button className={trainingTypeFilter === "Prático" ? "active" : ""} onClick={() => setTrainingTypeFilter("Prático")}><i className="prático" />Práticos<b>{PRACTICAL_TOTALS_BY_SPRINT[selectedSprint]}</b></button>
          <button className={trainingTypeFilter === "Comportamental" ? "active" : ""} onClick={() => setTrainingTypeFilter("Comportamental")}><i className="comportamental" />Comportamental<b>1</b></button>
          {selectedSprint === 3 && <button className={trainingTypeFilter === "Parceiro" ? "active" : ""} onClick={() => setTrainingTypeFilter("Parceiro")}><i className="parceiro" />Parceiros<b>{partnerTrainings.length}</b></button>}
        </div>
        <div className="training-list">{sprintTrainings.length ? sprintTrainings.map((t, index) => <article key={`${t.code}-${index}`}><span className={`training-type ${t.type.toLowerCase()}`}>{t.type === "Prático" ? "⚙" : t.type === "Parceiro" || t.type === "Comportamental" ? "◆" : "▶"}</span><div><strong>{t.name}</strong><p>{t.code}</p></div><span className="mode">{t.type === "Prático" ? "Prático · TT AG" : t.type === "Parceiro" ? "Parceiro · TT PA · Sprint 3" : t.type === "Comportamental" ? `Comportamental · Sprint ${t.sprint}` : "CNHi"}</span></article>) : <p className="training-empty">Nenhum treinamento encontrado neste filtro.</p>}</div>
      </section>
    </>
  );

  const renderProfessionals = () => {
    const selected = professionalProfile?.professional;
    const approvedTrainingRows = (professionalProfile?.progress || []).filter((item) => item.status === "APROVADO");
    const approvedCodes = new Set(approvedTrainingRows.map((item) => item.training_code));
    const completionDates = new Map(approvedTrainingRows.map((item) => [item.training_code, item.completed_at]));
    const currentTrainings = selected ? trainings.filter((training) => training.sprint === selected.sprint) : [];
    const practicalMap = new Map((professionalProfile?.practicalValidations || []).map((item) => [item.training_code, item]));
    const currentAcademyTrainings = currentTrainings.filter((training) => training.type === "CNHi");
    const currentPracticalTrainings = currentTrainings.filter((training) => training.type === "Prático");
    const currentPartnerTrainings = currentTrainings.filter((training) => training.type === "Parceiro");
    const currentBehavioralTraining = behavioralTrainings.find((training) => training.sprint === selected?.sprint);
    const currentTotals = selected
      ? completedTotalsForSprint(approvedTrainingRows, selected.sprint)
      : { cnhi: 0, practical: 0, ttPa: 0 };
    const completedCurrentAcademyTotalFromCatalog = currentAcademyTrainings
      .filter((training) => approvedCodes.has(training.code)).length;
    // Sprint 1 has six validated header-backed CNHi items that are part of its
    // official total (53), but are not rendered as standalone catalog rows.
    const usesValidatedSprintOneTotal = selected?.sprint === 1
      && ["Jonas dos Santos Monteiro", "Wesllyn Paulo Marques Ribeiro", "Marcelo Vaz Gomes"]
        .includes(selected.name.trim());
    const completedCurrentAcademyTotal = usesValidatedSprintOneTotal
      ? trainingTotalsForSprint(selected.sprint).cnhi
      : completedCurrentAcademyTotalFromCatalog;
    const expectedCurrentTotals = selected
      ? trainingTotalsForSprint(selected.sprint)
      : { cnhi: 0, practical: 0 };
    const evaluationLabels: Record<string, string> = {
      technical: "Avaliação técnica", behavioral: "Avaliação comportamental",
      practical: "Avaliação prática", one_to_one: "Avaliação 1:1",
    };
    const currentEvaluations = ["technical", "behavioral", "practical", "one_to_one"].map((type) => {
      const stored = (professionalProfile?.evaluations || []).find((item) => item.sprint === selected?.sprint && item.evaluation_type === type);
      return { type, label: evaluationLabels[type], status: stored?.status || "PENDENTE", file: stored };
    });
    const approvedEvaluations = currentEvaluations.filter((item) => item.status === "OK").length;
    const behavioralTrainingCompleted = currentBehavioralTraining ? approvedCodes.has(currentBehavioralTraining.code) : false;
    return (
      <>
        <div className="page-heading">
          <div><p className="eyebrow">Perfil profissional {house ? `· ${house}` : ""}</p><h1>Profissionais da trilha</h1><p>Pesquise um integrante e consulte sua trajetória completa no Programa Chave do Saber.</p></div>
          <span className="database-badge">{allowedPeople.length} profissionais ativos</span>
        </div>
        <section className="professional-browser">
          <aside className="panel professional-directory">
            <div className="directory-head"><h2>Localizar profissional</h2><div className="search">⌕ <input value={profileSearch} onChange={(event) => setProfileSearch(event.target.value)} placeholder="Digite o nome..." /></div></div>
            <div className="directory-list">
              {profilePeople.map((person) => <button key={person.id} className={selectedProfessionalId === person.id ? "active" : ""} onClick={() => setSelectedProfessionalId(person.id)}>
                <span className="profile-avatar">{person.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span>
                <span><strong>{person.name}</strong><small>{person.unit} · Sprint {person.sprint}</small></span><b>›</b>
              </button>)}
              {!profilePeople.length && <div className="directory-empty">Nenhum profissional encontrado.</div>}
            </div>
          </aside>
          <div className="profile-column">
            {profileLoading ? <section className="panel profile-loading">Carregando perfil...</section> : selected ? <>
              <section className="panel biography-card">
                <div className="biography-hero">
                  <span className="biography-avatar">{selected.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span>
                  <div><p>Perfil profissional</p><h2>{selected.name}</h2><span>{selected.position || "Profissional técnico"}</span></div>
                  <span className={`status ${selected.status === "Concluído" ? "success" : ""}`}>{selected.status}</span>
                </div>
                <div className="profile-overview">
                  <article>
                    <small>Sprint atual</small>
                    <strong>Sprint {selected.sprint}</strong>
                    <span>{sprintMeta[selected.sprint - 1]?.label}</span>
                  </article>
                  <article>
                    <small>Progresso acumulado</small>
                    <strong>{selected.progress}%</strong>
                    <span>Do Sprint 1 ao total da trilha</span>
                  </article>
                </div>
                <div className="profile-progress"><div><strong>Evolução acumulada da trilha</strong><span>{selected.progress}% concluído</span></div><span className="bar"><i style={{ width: `${selected.progress}%` }} /></span><small>Acumulado ponderado dos treinamentos confirmados na BASE CNHI e no TT AG.</small></div>
              </section>
              <section className="profile-training-grid">
                <article className="panel profile-training-card">
                  <div className="panel-title"><div><h2>CNHi Academy</h2><p>Treinamentos da sprint atual atualizados pela importação</p></div><span className={`count-chip ${completedCurrentAcademyTotal >= expectedCurrentTotals.cnhi ? "success" : ""}`}>{Math.min(completedCurrentAcademyTotal, expectedCurrentTotals.cnhi)}/{expectedCurrentTotals.cnhi}</span></div>
                  <div className="profile-training-list">
                    {currentAcademyTrainings.length ? currentAcademyTrainings.map((training) => {
                      const done = approvedCodes.has(training.code);
                      const completedAt = completionDates.get(training.code);
                      return <div key={training.code}><span className={done ? "done-icon" : "pending-icon"}>{done ? "✓" : "○"}</span><div><strong>{training.name}</strong><small>{training.code} · {done && completedAt ? `Concluído em ${new Date(completedAt).toLocaleDateString("pt-BR")}` : "Pendente de data válida"}</small></div></div>;
                    }) : <p className="list-empty">Nenhum treinamento CNHi nesta sprint.</p>}
                  </div>
                </article>
                <article className="panel profile-training-card">
                  <div className="panel-title"><div><h2>Treinamentos práticos</h2><p>Validados pelo supervisor com OS ou justificativa</p></div><span className={`count-chip ${currentTotals.practical >= PRACTICAL_TOTALS_BY_SPRINT[selected.sprint] ? "success" : ""}`}>{Math.min(currentTotals.practical, PRACTICAL_TOTALS_BY_SPRINT[selected.sprint])}/{PRACTICAL_TOTALS_BY_SPRINT[selected.sprint]}</span></div>
                  <div className="profile-training-list">
                    {currentPracticalTrainings.length ? currentPracticalTrainings.map((training) => {
                      const validation = practicalMap.get(training.code);
                      return <div key={training.code}><span className={validation ? "done-icon" : "pending-icon"}>{validation ? "✓" : "○"}</span><div><strong>{training.name}</strong><small>{training.code} · {validation ? validation.evidence_type === "OS" ? `Validado · OS ${validation.os_number}` : "Validado" : "Aguardando validação"}</small></div></div>;
                    }) : <p className="list-empty">Nenhum treinamento prático nesta sprint.</p>}
                  </div>
                </article>
                {selected.sprint === 3 && <article className="panel profile-training-card">
                  <div className="panel-title"><div><h2>Treinamentos de parceiros</h2><p>Acompanhados no Sprint 3; pendências não bloqueiam o avanço</p></div><span className={`count-chip ${currentTotals.ttPa >= expectedCurrentTotals.ttPa ? "success" : ""}`}>{Math.min(currentTotals.ttPa, expectedCurrentTotals.ttPa)}/{expectedCurrentTotals.ttPa}</span></div>
                  <div className="profile-training-list">
                    {currentPartnerTrainings.map((training) => {
                      const done = approvedCodes.has(training.code);
                      return <div key={training.code}><span className={done ? "done-icon" : "pending-icon"}>{done ? "✓" : "○"}</span><div><strong>{training.name}</strong><small>{training.code} · {done ? "Concluído" : "Pendente"}</small></div></div>;
                    })}
                  </div>
                </article>}
                <article className="panel profile-training-card">
                  <div className="panel-title"><div><h2>Comportamental</h2><p>Desenvolvimento comportamental previsto para a sprint atual</p></div><span className={`count-chip ${behavioralTrainingCompleted ? "success" : ""}`}>{behavioralTrainingCompleted ? 1 : 0}/1</span></div>
                  <div className="profile-training-list">
                    {currentBehavioralTraining && <div><span className={behavioralTrainingCompleted ? "done-icon" : "pending-icon"}>{behavioralTrainingCompleted ? "✓" : "○"}</span><div><strong>{currentBehavioralTraining.name}</strong><small>{currentBehavioralTraining.code} · {behavioralTrainingCompleted ? "Realização validada pela Assistente de RH" : "Aguardando data e validação do treinamento"}</small></div></div>}
                  </div>
                </article>
              </section>
              <section className="panel evaluation-panel">
                <div className="panel-title"><div><h2>Avaliações da Sprint {selected.sprint}</h2><p>Etapas obrigatórias para avançar · {approvedEvaluations} de 4 concluídas</p></div><span className={`count-chip ${approvedEvaluations === 4 ? "success" : ""}`}>{approvedEvaluations}/4</span></div>
                <div className="evaluation-grid">
                  {currentEvaluations.map((evaluation) => <article key={evaluation.type} className={evaluation.status === "OK" ? "complete" : ""}>
                    <div className="evaluation-card-head">
                      <span className="evaluation-status-icon">{evaluation.status === "OK" ? "✓" : evaluation.file?.filename ? "⇧" : "○"}</span>
                      <div><strong>{evaluation.label}</strong><small>{evaluation.file?.replacement_status === "PENDING" ? "Substituição solicitada · aguardando autorização do RH" : evaluation.file?.replacement_status === "APPROVED" ? "Substituição autorizada · novo upload liberado" : evaluation.status === "OK" ? "Documento recebido" : evaluation.file?.filename ? "Aguardando conferência do RH" : "Documento ainda não enviado"}</small></div>
                      <b className={`evaluation-status ${evaluation.status === "OK" ? "confirmed" : evaluation.file?.filename ? "review" : "pending"}`}>{evaluation.status === "OK" ? "Confirmado" : evaluation.file?.filename ? "Em análise" : "Pendente"}</b>
                    </div>
                    <div className={`evaluation-document ${evaluation.file?.filename ? "has-file" : ""}`}>
                      <span>▤</span><div><small>Documento da avaliação</small><strong title={evaluation.file?.filename || undefined}>{evaluation.file?.filename || "Nenhum arquivo anexado"}</strong></div>
                      {evaluation.file?.filename && <a className="evaluation-file" href={`/api/evaluation-files?professionalId=${encodeURIComponent(selected.id)}&sprint=${selected.sprint}&evaluationType=${evaluation.type}`} target="_blank" rel="noreferrer">Visualizar</a>}
                    </div>
                    <div className="evaluation-actions">
                      {!assistantRh && !viewer && !evaluation.file?.filename && <label className="evaluation-upload"><span>⇧</span>Fazer upload do documento<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={validationBusy} onChange={(event) => { const file = event.target.files?.[0]; if (file) uploadEvaluationFile(evaluation.type, file); event.currentTarget.value = ""; }} /></label>}
                      {!assistantRh && !viewer && evaluation.file?.filename && (!evaluation.file.replacement_status || evaluation.file.replacement_status === "COMPLETED") && <button className="evaluation-replacement-request" disabled={validationBusy} onClick={() => manageEvaluationReplacement(evaluation.type, "request")}>↻ Solicitar substituição</button>}
                      {!assistantRh && !viewer && evaluation.file?.replacement_status === "PENDING" && <span className="evaluation-replacement-state pending">Aguardando autorização do RH</span>}
                      {!assistantRh && !viewer && evaluation.file?.replacement_status === "APPROVED" && <label className="evaluation-upload approved"><span>⇧</span>Enviar novo documento<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={validationBusy} onChange={(event) => { const file = event.target.files?.[0]; if (file) uploadEvaluationFile(evaluation.type, file); event.currentTarget.value = ""; }} /></label>}
                      {assistantRh && evaluation.file?.replacement_status === "PENDING" && <button className="evaluation-check replacement" disabled={validationBusy} onClick={() => manageEvaluationReplacement(evaluation.type, "approve")}>✓ Autorizar substituição</button>}
                      {assistantRh && evaluation.status !== "OK" && <button className="evaluation-check" disabled={validationBusy || !evaluation.file?.filename} title={!evaluation.file?.filename ? "A prova precisa ser anexada pelo Supervisor." : ""} onClick={() => confirmEvaluation(evaluation.type)}>✓ Confirmar recebimento</button>}
                      {(viewer || (assistantRh && evaluation.status === "OK" && evaluation.file?.replacement_status !== "PENDING")) && <span className="evaluation-readonly">{evaluation.status === "OK" ? "✓ Avaliação conferida" : "Somente visualização"}</span>}
                    </div>
                  </article>)}
                </div>
                {approvedEvaluations < 4 && <div className="evaluation-gate">O avanço de Sprint é bloqueado somente pela documentação pendente. Treinamentos CNHi, práticos, comportamentais ou de parceiros pendentes continuam visíveis, mas não impedem o avanço.</div>}
                {approvedEvaluations === 4 && selected.sprint < 6 && <div className="evaluation-gate"><strong>Apto para avançar.</strong> A documentação obrigatória está completa. {assistantRh ? <button className="admin-primary" disabled={validationBusy} onClick={advanceSprint}>{validationBusy ? "Processando..." : "Avançar para o Sprint seguinte"}</button> : "A confirmação deve ser feita pela Assistente de RH."}</div>}
                {approvedEvaluations === 4 && selected.sprint === 6 && <div className="evaluation-gate"><strong>Documentação final completa.</strong> O profissional concluiu a etapa documental do último Sprint.</div>}
              </section>
              <section className="panel sprint-history-panel">
                <div className="panel-title"><div><h2>Histórico de Sprints</h2><p>Registros preservados a partir de 11/08/2026, gerados no avanço de cada profissional.</p></div><span className="database-badge">{professionalProfile?.sprintHistory?.length || 0} registros</span></div>
                {professionalProfile?.sprintHistory?.length ? <div className="sprint-history-list">
                  {professionalProfile.sprintHistory.map((entry) => <article key={entry.id}>
                    <span className="sprint-history-number">{entry.previous_sprint}</span>
                    <div><strong>Sprint {entry.previous_sprint} · {sprintMeta[entry.previous_sprint - 1]?.label}</strong><small>Concluído em {new Date(entry.advanced_at).toLocaleString("pt-BR")} · Avanço realizado por {entry.advanced_by}</small></div>
                    <div className="sprint-history-totals"><span><b>{entry.snapshot.totals.trainingsCompleted}</b> treinamentos</span><span><b>{entry.snapshot.totals.evaluationsCompleted}/4</b> avaliações</span><span><b>{entry.snapshot.totals.practicalValidations}</b> validações práticas</span></div>
                    <details className="sprint-history-details"><summary>{entry.snapshot.preservedFromSourcePortal ? "Ver registro preservado do portal anterior" : "Ver detalhes preservados do Sprint"}</summary><div>
                      {entry.snapshot.preservedFromSourcePortal && <section className="legacy-history-note"><h4>Histórico preservado</h4><small>Este avanço veio do portal anterior sem o detalhamento individual de treinamentos e avaliações. O registro original foi mantido sem alterações.</small></section>}
                      <section><h4>Treinamentos concluídos</h4>{entry.snapshot.trainings.length ? entry.snapshot.trainings.map((item) => { const training = trainingCatalog.find((catalogItem) => catalogItem.code === item.training_code); return <p key={item.training_code}><b>✓</b><span><strong>{training?.name || item.training_code}</strong><small>{item.training_code}{item.completed_at ? ` · ${new Date(item.completed_at).toLocaleDateString("pt-BR")}` : ""}</small></span></p>; }) : <small>Nenhum treinamento concluído registrado.</small>}</section>
                      <section><h4>Avaliações</h4>{entry.snapshot.evaluations.map((item) => <p key={item.evaluation_type}><b>{item.status === "OK" ? "✓" : "○"}</b><span>{evaluationLabels[item.evaluation_type] || item.evaluation_type}</span></p>)}</section>
                    </div></details>
                  </article>)}
                </div> : <div className="history-empty"><span>◫</span><p>Nenhum Sprint avançado desde 11/08/2026. O histórico começará no próximo avanço deste profissional.</p></div>}
              </section>
            </> : <section className="panel profile-loading">Selecione um profissional para visualizar a trajetória.</section>}
          </div>
        </section>
      </>
    );
  };

  const renderPracticalValidations = () => {
    const selected = professionalProfile?.professional;
    const validationMap = new Map((professionalProfile?.practicalValidations || []).map((item) => [item.training_code, item]));
    const practicals = selected ? trainings.filter((training) => training.sprint === selected.sprint && training.type === "Prático") : [];
    const partners = selected?.sprint === 3 ? partnerTrainings : [];
    const renderValidationItem = (training: Training) => {
      const validation = validationMap.get(training.code);
      return <article key={training.code}><span className={`validation-state ${validation ? "done" : ""}`}>{validation ? "✓" : "○"}</span><div><strong>{training.name}</strong><small>{training.code} · {validation ? validation.evidence_type === "OS" ? `Comprovado pela OS ${validation.os_number}` : `Não se aplica: ${validation.justification}` : "Ainda não validado"}</small>{validation && <em>Validado por {validation.validated_by}</em>}</div><button className={validation ? "outline-button" : "admin-primary"} onClick={() => { setEvidenceType("OS"); setValidationTarget(training); }}>{validation ? "Revisar" : "Validar"}</button></article>;
    };
    return (
      <>
        <div className="page-heading">
          <div><p className="eyebrow">Controle do supervisor {house ? `· ${house}` : ""}</p><h1>Validações práticas</h1><p>Confirme a execução por número da OS ou registre uma justificativa quando a atividade não se aplicar.</p></div>
          <span className="database-badge">Sem necessidade de anexos</span>
        </div>
        <section className="validation-layout">
          <aside className="panel professional-directory">
            <div className="directory-head"><h2>Escolha o profissional</h2><div className="search">⌕ <input value={profileSearch} onChange={(event) => setProfileSearch(event.target.value)} placeholder="Digite o nome..." /></div></div>
            <div className="directory-list">{profilePeople.map((person) => <button key={person.id} className={selectedProfessionalId === person.id ? "active" : ""} onClick={() => setSelectedProfessionalId(person.id)}><span className="profile-avatar">{person.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><span><strong>{person.name}</strong><small>{person.unit} · Sprint {person.sprint}</small></span><b>›</b></button>)}</div>
          </aside>
          <section className="panel validation-panel">
            <div className="panel-title"><div><h2>{selected?.name || "Selecione um profissional"}</h2><p>{selected ? `Validações da Sprint ${selected.sprint}` : "Escolha um nome para iniciar"}</p></div></div>
            {selected && <>
              <div className="validation-group-head"><div><span className="validation-group-icon practical">⚙</span><div><h3>Treinamentos práticos</h3><p>Atividades práticas previstas para a Sprint {selected.sprint}</p></div></div><b>{practicals.filter((training) => validationMap.has(training.code)).length}/{practicals.length}</b></div>
              <div className="validation-list">
                {practicals.map(renderValidationItem)}
                {!practicals.length && <p className="list-empty">Não existem treinamentos práticos cadastrados nesta sprint.</p>}
              </div>
              {selected.sprint === 3 && <>
                <div className="validation-group-head partner"><div><span className="validation-group-icon partner">◆</span><div><h3>Treinamentos parceiros</h3><p>TT PA destinado exclusivamente ao Sprint 3</p></div></div><b>{partners.filter((training) => validationMap.has(training.code)).length}/{partners.length}</b></div>
                <div className="validation-list partner-list">
                  {partners.map(renderValidationItem)}
                </div>
              </>}
            </>}
          </section>
        </section>
      </>
    );
  };

  const renderSchedule = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const statusFor = (item: PendingScheduleItem) => {
      if (item.completed) return "Concluída";
      if (!item.plannedDate) return "Sem data";
      return new Date(`${item.plannedDate}T00:00:00`) < today ? "Atrasado" : "No prazo";
    };
    const onboardingReady = new Map(onboarding.map((item) => [
      item.id, item.tna_status === "REGULARIZADO" && item.term_status === "REGULARIZADO",
    ]));
    const visibleItems = scheduleItems.filter((item) => {
      const query = scheduleSearch.trim().toLowerCase();
      const matchesSearch = !query || item.professional.toLowerCase().includes(query) ||
        item.training.toLowerCase().includes(query) || item.code.toLowerCase().includes(query);
      const status = statusFor(item);
      const matchesStatus = scheduleStatus === "Todos" || status === scheduleStatus;
      const date = item.plannedDate ? new Date(`${item.plannedDate}T12:00:00`) : null;
      const inWeek = date ? Math.abs(date.getTime() - today.getTime()) <= 7 * 86400000 : false;
      const matchesPeriod = schedulePeriod === "Todos" || (schedulePeriod === "Semana" ? inWeek : item.plannedDate?.startsWith(scheduleMonth));
      const matchesProfessional = schedulePersonFilter === "ALL" || item.professionalId === schedulePersonFilter;
      return matchesSearch && matchesStatus && matchesPeriod && matchesProfessional && (scheduleType === "Todos" || item.type === scheduleType);
    });
    const selectedSchedulePerson = allowedPeople.find((person) => person.id === schedulePersonFilter);
    const monthLabel = new Date(`${scheduleMonth}-01T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const personScopedItems = schedulePersonFilter && schedulePersonFilter !== "ALL"
      ? scheduleItems.filter((item) => item.professionalId === schedulePersonFilter)
      : scheduleItems;
    const programmedInMonth = personScopedItems.filter((item) => item.plannedDate?.startsWith(scheduleMonth));
    const completedInMonth = programmedInMonth.filter((item) => item.completed);
    const onTimeInMonth = programmedInMonth.filter((item) => statusFor(item) === "No prazo");
    const overdueInMonth = programmedInMonth.filter((item) => statusFor(item) === "Atrasado");
    const adherence = programmedInMonth.length
      ? Math.round((completedInMonth.length / programmedInMonth.length) * 100)
      : 0;
    const lastDueDate = programmedInMonth.map((item) => item.plannedDate as string).sort().at(-1);
    const lastDueLabel = lastDueDate
      ? new Date(`${lastDueDate}T12:00:00`).toLocaleDateString("pt-BR")
      : null;
    const exportScheduleExcel = async () => {
      const XLSX = await import("xlsx");
      const rows = visibleItems.map((item) => ({
        Profissional: item.professional, Unidade: item.unit, Sprint: `Sprint ${item.sprint}`,
        Treinamento: item.training, Código: item.code, Tipo: item.type,
        "Data programada": item.plannedDate ? new Date(`${item.plannedDate}T12:00:00`).toLocaleDateString("pt-BR") : "",
        Situação: statusFor(item),
      }));
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Informação: "Nenhuma atividade encontrada para os filtros selecionados." }]);
      worksheet["!cols"] = rows.length
        ? [{ wch: 36 }, { wch: 18 }, { wch: 12 }, { wch: 46 }, { wch: 16 }, { wch: 12 }, { wch: 18 }, { wch: 14 }]
        : [{ wch: 60 }];
      XLSX.utils.book_append_sheet(workbook, worksheet, "Cronograma");
      const professionalName = selectedSchedulePerson?.name.replace(/\s+/g, "_") || house || "Geral";
      XLSX.writeFile(workbook, `Cronograma_${professionalName}_${scheduleMonth}.xlsx`);
      setDashboardNotice("Cronograma exportado em Excel com sucesso.");
    };
    const exportSchedulePdf = () => {
      const professionalLabel = selectedSchedulePerson?.name || (houseUnit ? `Todos os profissionais · ${houseUnit}` : "Todos os profissionais");
      const rows = visibleItems.map((item) => `<tr><td><strong>${safeText(item.professional)}</strong><small>${safeText(item.unit)}</small></td><td>Sprint ${item.sprint}</td><td><strong>${safeText(item.training)}</strong><small>${safeText(item.code)}</small></td><td>${safeText(item.type)}</td><td>${item.plannedDate ? new Date(`${item.plannedDate}T12:00:00`).toLocaleDateString("pt-BR") : "—"}</td><td><span class="${statusFor(item) === "Atrasado" ? "late" : "ok"}">${safeText(statusFor(item))}</span></td></tr>`).join("");
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Cronograma Chave do Saber</title><style>
        @page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;font:10px Arial,sans-serif;color:#17243b;background:#fff}
        .header{display:flex;align-items:center;justify-content:space-between;padding:18px 22px;border-radius:14px 14px 0 0;background:linear-gradient(115deg,#082b66,#145bab);color:#fff}
        .brand{display:flex;align-items:center;gap:12px}.mark{display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:#ffd719;color:#0b3979;font-size:22px;font-weight:900}
        h1{margin:0;font-size:22px}.header p{margin:5px 0 0;color:#d6e4f5}.ref{text-align:right}.ref strong{display:block;font-size:13px}.ref span{color:#ffe36b}
        .summary{display:grid;grid-template-columns:2fr repeat(4,1fr);gap:8px;padding:13px 0}.summary article{border:1px solid #dce5f0;border-radius:9px;padding:10px 12px;background:#f7faff}.summary small{display:block;color:#738095}.summary strong{display:block;margin-top:4px;color:#0f4f9c;font-size:16px}.summary .person strong{font-size:12px}
        table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #dce4ee;border-radius:10px;overflow:hidden}th{padding:9px;background:#0e448d;color:#fff;text-align:left}td{padding:8px;border-top:1px solid #e4e9f0;vertical-align:top}tr:nth-child(even) td{background:#f7f9fc}td small{display:block;margin-top:3px;color:#7a8798}.ok,.late{display:inline-block;padding:4px 7px;border-radius:10px;background:#e8f7ef;color:#247b53;font-weight:700}.late{background:#fff0e8;color:#b95018}
        footer{display:flex;justify-content:space-between;margin-top:10px;color:#7d8999;font-size:8px}
      </style></head><body>
        <div class="header"><div class="brand"><div class="mark">CS</div><div><h1>Cronograma de Treinamentos</h1><p>Programa Chave do Saber · Agromax New Holland</p></div></div><div class="ref"><strong>${safeText(monthLabel)}</strong><span>${safeText(houseUnit || "Visão consolidada")}</span></div></div>
        <section class="summary"><article class="person"><small>Profissional selecionado</small><strong>${safeText(professionalLabel)}</strong></article><article><small>Programadas</small><strong>${programmedInMonth.length}</strong></article><article><small>Concluídas</small><strong>${completedInMonth.length}</strong></article><article><small>No prazo</small><strong>${onTimeInMonth.length}</strong></article><article><small>Atrasadas</small><strong>${overdueInMonth.length}</strong></article></section>
        <table><thead><tr><th>Profissional</th><th>Sprint</th><th>Treinamento</th><th>Tipo</th><th>Data</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="6">Nenhuma atividade encontrada para os filtros selecionados.</td></tr>'}</tbody></table>
        <footer><span>Emitido em ${new Date().toLocaleString("pt-BR")}</span><span>Documento gerado pelo Portal Chave do Saber</span></footer>
        <script>window.onload=()=>window.print()<\/script></body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setDashboardNotice("PDF do cronograma preparado para impressão ou salvamento.");
    };
    return (
      <>
        <div className="page-heading schedule-page-heading">
          <div><p className="eyebrow">Planejamento do Sprint atual {house ? `· ${house}` : ""}</p><h1>Cronograma de treinamentos</h1><p>Selecione o profissional, confira o Sprint disponível e programe somente as atividades dele.</p></div>
          <div className="heading-actions schedule-heading-actions"><label className="filter-label">Profissional<select value={schedulePersonFilter} onChange={(event) => { setSchedulePersonFilter(event.target.value); setBulkDates({}); }}><option value="">{house ? "Selecione um profissional" : "Todos os profissionais"}</option>{!house && <option value="ALL">Todos os profissionais</option>}{allowedPeople.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><label className="date-selector"><span>Período do cronograma</span><input className="month-input" type="month" value={scheduleMonth} onChange={(event) => setScheduleMonth(event.target.value)} /></label><span className="database-badge">{selectedSchedulePerson ? `Sprint disponível: ${selectedSchedulePerson.sprint}` : house ? "Selecione para visualizar o Sprint" : houseUnit || "Todas as unidades"}</span></div>
        </div>
        <section className="metric-grid schedule-metrics">
          <article><span className="metric-icon blue">◫</span><div><p>Atividades no cronograma</p><strong>{programmedInMonth.length}</strong><small>{lastDueLabel ? `até ${lastDueLabel}` : monthLabel}</small></div></article>
          <article><span className="metric-icon green">✓</span><div><p>Concluídas</p><strong>{completedInMonth.length}</strong><small>confirmadas na BASE CNHI ou TT AG</small></div></article>
          <article><span className="metric-icon yellow">⌛</span><div><p>No prazo</p><strong>{onTimeInMonth.length}</strong><small>programadas e ainda não vencidas</small></div></article>
          <article><span className="metric-icon orange">!</span><div><p>Atrasadas</p><strong>{overdueInMonth.length}</strong><small>data ultrapassada sem conclusão</small></div></article>
        </section>
        <section className="schedule-adherence-card">
          <div>
            <p>Resumo de {monthLabel}</p>
            <h2>O cronograma possui <strong>{programmedInMonth.length}</strong> {programmedInMonth.length === 1 ? "atividade" : "atividades"}{lastDueLabel ? ` com prazo até ${lastDueLabel}` : ""}.</h2>
            <span>{completedInMonth.length} concluída(s) · {onTimeInMonth.length} no prazo · {overdueInMonth.length} atrasada(s)</span>
          </div>
          <div className="adherence-score">
            <strong>{adherence}%</strong>
            <span>Aderência mensal</span>
            <small>{completedInMonth.length} de {programmedInMonth.length} realizadas</small>
          </div>
        </section>
        {assistantRh || viewer ? <section className="panel schedule-form-panel">
          <div className="panel-title"><div><h2>Cronogramas das casas</h2><p>A Assistente de RH acompanha as datas definidas por Ananindeua, Paragominas, Santarém e Tailândia.</p></div><span className="database-badge">Somente visualização</span></div>
          <p className="schedule-lock-note">A criação do cronograma é responsabilidade do acesso da respectiva casa.</p>
        </section> : house ? <section className="panel schedule-form-panel">
          <div className="panel-title"><div><h2>Montar cronograma em lote</h2><p>Informe as datas diretamente na lista abaixo e salve todas as atividades de uma vez.</p></div><span className="database-badge">Sprint atual · lançamento simultâneo</span></div>
          {!selectedSchedulePerson ? <div className="schedule-empty">Selecione um profissional acima para visualizar o Sprint e montar o cronograma individual.</div> : <>
            <div className="individual-schedule-summary"><strong>{selectedSchedulePerson.name}</strong><span>Sprint {selectedSchedulePerson.sprint}</span><small>{scheduleItems.filter((item) => item.professionalId === selectedSchedulePerson.id && !item.completed && !item.plannedDate).length} atividade(s) pendente(s) para programar</small></div>
            <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Treinamento pendente</th><th>Data prevista</th></tr></thead><tbody>
              {scheduleItems.filter((item) => !item.completed && !item.plannedDate && onboardingReady.get(item.professionalId) !== false && item.professionalId === schedulePersonFilter).map((item) => <tr key={`bulk-${item.professionalId}-${item.code}`}><td><strong>{item.professional}</strong><small className="table-subtitle">Sprint disponível: {item.sprint}</small></td><td>{item.training}<small className="table-subtitle">{item.code}</small></td><td><input type="date" value={bulkDates[`${item.professionalId}::${item.code}`] || ""} onChange={(e) => setBulkDates((current) => ({ ...current, [`${item.professionalId}::${item.code}`]: e.target.value }))} /></td></tr>)}
            </tbody></table></div></>}
          {onboarding.some((item) => item.tna_status !== "REGULARIZADO" || item.term_status !== "REGULARIZADO") && <p className="schedule-lock-note">Novos profissionais com TNA ou Termo pendente não aparecem para lançamento até a regularização no Onboarding.</p>}
          <div className="import-actions"><button className="admin-primary" disabled={scheduleBusy || !selectedSchedulePerson || !Object.values(bulkDates).some(Boolean)} onClick={saveBulkSchedule}>{scheduleBusy ? "Salvando..." : "Salvar cronograma do profissional"}</button></div>
        </section> : null}
        <section className="panel schedule-panel">
          <div className="admin-toolbar schedule-toolbar">
            <div className="schedule-primary-filters">
              <div className="search">⌕ <input value={scheduleSearch} onChange={(event) => setScheduleSearch(event.target.value)} placeholder="Buscar profissional ou treinamento..." /></div>
              <div className="segmented">{["Todos", "CNHi", "Prático"].map((type) => <button key={type} className={scheduleType === type ? "active" : ""} onClick={() => setScheduleType(type)}>{type}</button>)}</div>
              <div className="segmented">{["Todos", "Mês", "Semana"].map((period) => <button key={period} className={schedulePeriod === period ? "active" : ""} onClick={() => setSchedulePeriod(period)}>{period}</button>)}</div>
            </div>
            <div className="schedule-secondary-actions">
              <div className="segmented schedule-status-filter">{["Todos", "No prazo", "Atrasado"].map((status) => <button key={status} className={scheduleStatus === status ? "active" : ""} onClick={() => setScheduleStatus(status)}>{status}</button>)}</div>
              <div className="schedule-export-actions">
                <button className="export-button excel" onClick={exportScheduleExcel}>↓ Exportar Excel</button>
                <button className="export-button pdf" onClick={exportSchedulePdf}>↓ Gerar PDF</button>
              </div>
            </div>
          </div>
          {scheduleLoading ? <div className="schedule-empty">Carregando pendências da unidade...</div> :
            <div className="table-wrap"><table><thead><tr><th>Profissional</th><th>Sprint</th><th>Treinamento pendente</th><th>Tipo</th><th>Data programada</th><th>Situação</th><th></th></tr></thead><tbody>
              {visibleItems.map((item) => <tr key={`${item.professionalId}-${item.code}`}>
                <td><span className="avatar">{item.professional.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span><strong>{item.professional}</strong><small className="table-subtitle">{item.unit}</small></td>
                <td><span className="sprint-chip">Sprint {item.sprint}</span></td>
                <td><strong>{item.training}</strong><small className="table-subtitle">{item.code}</small></td>
                <td><span className={`training-kind ${item.type === "Prático" ? "practical" : ""}`}>{item.type}</span></td>
                <td>{item.plannedDate && house && !viewer ? <div className="schedule-edit"><input type="date" value={scheduleEditDates[item.scheduleId || ""] ?? item.plannedDate} onChange={(e) => item.scheduleId && setScheduleEditDates((current) => ({ ...current, [item.scheduleId!]: e.target.value }))} /><button className="outline-button" disabled={scheduleBusy || !item.scheduleId || !scheduleEditDates[item.scheduleId]} onClick={() => editSchedule(item)}>Salvar edição</button></div> : item.plannedDate ? new Date(`${item.plannedDate}T12:00:00`).toLocaleDateString("pt-BR") : "—"}</td>
                <td><span className={`status ${statusFor(item) === "Concluída" || statusFor(item) === "No prazo" ? "success" : "danger"}`}>{statusFor(item)}</span>{item.updatedBy && <small className="table-subtitle">por {item.updatedBy}</small>}</td>
                <td>{item.plannedDate && !house ? <span className="schedule-locked" title="Cronograma somente para visualização">🔒</span> : null}</td>
              </tr>)}
              {!visibleItems.length && <tr><td colSpan={7}><div className="schedule-empty">Nenhum treinamento pendente encontrado para este filtro.</div></td></tr>}
            </tbody></table></div>}
        </section>
        <section className="panel schedule-history-panel">
          <div className="panel-title"><div><h2>Histórico do cronograma</h2><p>Consulta dos registros realizados pelas casas.</p></div><span className="database-badge">Somente visualização · {scheduleHistory.length} registros</span></div>
          <div className="table-wrap"><table><thead><tr><th>Ação</th><th>Profissional</th><th>Treinamento</th><th>Data anterior</th><th>Nova data</th><th>Responsável</th><th>Registro</th></tr></thead><tbody>
            {scheduleHistory.map((entry) => {
              const item = scheduleItems.find((schedule) => schedule.professionalId === entry.professional_id && schedule.code === entry.training_code);
              return <tr key={entry.id}><td><span className="training-kind">{entry.action === "ALTERAÇÃO" ? "Alteração" : "Programação"}</span></td><td>{item?.professional || "Profissional"}</td><td><strong>{item?.training || entry.training_code}</strong><small className="table-subtitle">{entry.training_code}</small></td><td>{entry.previous_date ? new Date(`${entry.previous_date}T12:00:00`).toLocaleDateString("pt-BR") : "—"}</td><td>{new Date(`${entry.new_date}T12:00:00`).toLocaleDateString("pt-BR")}</td><td>{entry.changed_by}</td><td>{new Date(entry.changed_at).toLocaleString("pt-BR")}</td></tr>;
            })}
            {!scheduleHistory.length && <tr><td colSpan={7}><div className="schedule-empty">Nenhuma atividade registrada no cronograma.</div></td></tr>}
          </tbody></table></div>
        </section>
      </>
    );
  };

  return (
    <main className="app-shell">
      <aside>
        <LogoMark compact />
        <nav>
          {(viewer
            ? [["Visão geral", "⌂"], ["Treinamentos", "◫"], ["Onboarding", "◎"], ["Profissionais", "♟"], ["Cronograma", "▦"], ["Avaliação", "★"], ["Relatórios", "▥"]]
            : assistantRh
            ? [["Visão geral", "⌂"], ["Treinamentos", "◫"], ["Onboarding", "◎"], ["Profissionais", "♟"], ["Cronograma", "▦"], ["Comportamental", "◆"], ["Avaliação", "★"], ["Atualização CNHi", "⇧"], ["Relatórios", "▥"]]
            : [["Visão geral", "⌂"], ["Treinamentos", "◫"], ["Onboarding", "◎"], ["Profissionais", "♟"], ["Cronograma", "▦"], ["Avaliação", "★"], ["Validações práticas", "⇧"], ["Relatórios", "▥"]]
          ).map(([item, icon]) => <button key={item} className={active === item ? "active" : ""} onClick={() => setActive(item)}><span>{icon}</span>{item}</button>)}
        </nav>
        <div className="sidebar-bottom"><button className={active === "Configurações" ? "active" : ""} onClick={() => setActive("Configurações")}><span>⚙</span>Configurações</button><div className="support-card"><span>?</span><strong>Precisa de ajuda?</strong><p>Consulte o guia do programa.</p><button onClick={() => setActive("Guia")}>Ver guia</button></div><div className="portal-version">Portal Chave do Saber · v{PORTAL_VERSION}</div></div>
      </aside>
      <section className="workspace">
        <header><div className="mobile-brand"><LogoMark compact /></div><p>Atualizações do programa em tempo real</p><div className="header-actions"><div className="notification-center"><button className="notification-bell" aria-label={`Notificações: ${notifications.filter((item) => !item.is_read).length} não lidas`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>🔔{notifications.some((item) => !item.is_read) && <b>{Math.min(9, notifications.filter((item) => !item.is_read).length)}{notifications.filter((item) => !item.is_read).length > 9 ? "+" : ""}</b>}</button>{notificationsOpen && <div className="notification-popover"><div className="notification-head"><div><strong>Notificações</strong><small>{notifications.filter((item) => !item.is_read).length} não lidas</small></div><button onClick={readAllNotifications} disabled={!notifications.some((item) => !item.is_read)}>Marcar todas como lidas</button></div><div className="notification-list">{notifications.map((item) => <button key={item.id} className={item.is_read ? "read" : "unread"} onClick={() => readNotification(item)}><span className="notification-symbol">{item.target_module === "Cronograma" ? "▦" : item.title.includes("Sprint") ? "→" : "✓"}</span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString("pt-BR")} · {item.actor}</small></div>{!item.is_read && <i />}</button>)}{!notifications.length && <div className="notification-empty"><span>✓</span><strong>Tudo em dia</strong><p>Não há novas movimentações para o seu perfil.</p></div>}</div></div>}</div><div className="profile"><span>{assistantRh ? "RH" : viewer ? "V" : house || "RS"}</span><div><strong>{assistantRh ? "Assistente de RH" : viewer ? "Visualizador" : houseUnit || "Rennan Silva"}</strong><small>{assistantRh ? "Acompanhamento e avaliações" : viewer ? `Somente leitura · ${house}` : house ? `Acesso da casa ${house}` : "Supervisor de Serviços"}</small></div><button onClick={onLogout} title="Sair">⌄</button></div></div></header>
        <div className="page-content">
          {dashboardNotice && <div className="notice"><span>✓</span>{dashboardNotice}<button onClick={() => setDashboardNotice("")}>×</button></div>}
          {active === "Treinamentos" ? renderSprints() : active === "Visão geral" ? renderOverview() : active === "Profissionais" ? renderProfessionals() : active === "Onboarding" ? renderOnboarding() : active === "Cronograma" ? renderSchedule() : active === "Avaliação" ? renderAssessments() : active === "Comportamental" && assistantRh ? renderBehavioral() : active === "Atualização CNHi" && assistantRh ? renderRhImport() : active === "Validações práticas" && !viewer ? renderPracticalValidations() : active === "Relatórios" || active === "Configurações" || active === "Guia" ? <PortalModule module={active} scope={assistantRh ? "Assistente de RH · Todas as casas" : viewer ? `Visualizador · ${houseUnit}` : houseUnit ? `${houseUnit} · ${house}` : "Supervisor · Todas as casas"} house={house} /> : <section className="empty-state"><span>◫</span><h1>{active}</h1><p>Este módulo será desenvolvido na próxima etapa do portal.</p><button onClick={() => setActive("Visão geral")} className="primary-button">Voltar à visão geral</button></section>}
        </div>
      </section>
      {validationTarget && <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><p>Validação do supervisor</p><h2>{validationTarget.name}</h2></div><button onClick={() => setValidationTarget(null)}>×</button></div><form onSubmit={validatePracticalTraining}>
        <label>Forma de comprovação<select value={evidenceType} onChange={(event) => setEvidenceType(event.target.value as "OS" | "NAO_SE_APLICA")}><option value="OS">Número da OS</option><option value="NAO_SE_APLICA">Não se aplica</option></select></label>
        {evidenceType === "OS" ? <label>Número da OS<input name="osNumber" required placeholder="Ex.: 15429" /></label> : <label>Justificativa obrigatória<textarea name="justification" required placeholder="Explique por que esta atividade não se aplica ao profissional." /></label>}
        <div className="validation-summary"><strong>{professionalProfile?.professional.name}</strong><span>Sprint {validationTarget.sprint} · {validationTarget.code}</span></div>
        <div className="modal-actions"><button type="button" onClick={() => setValidationTarget(null)}>Cancelar</button><button className="admin-primary" disabled={validationBusy} type="submit">{validationBusy ? "Salvando..." : "Confirmar validação"}</button></div>
      </form></div></div>}
    </main>
  );
}

export default function Home() {
  const [role, setRole] = useState<AccessRole | null>(null);
  if (role === "admin") return <AdminPanel onLogout={() => setRole(null)} />;
  if (role === "supervisor") return <Dashboard onLogout={() => setRole(null)} />;
  if (role === "rh") return <Dashboard assistantRh onLogout={() => setRole(null)} />;
  if (role === "ANA" || role === "PGM" || role === "STM" || role === "TAI") return <Dashboard house={role} onLogout={() => setRole(null)} />;
  if (role?.startsWith("viewer-")) return <Dashboard viewer house={role.slice(7) as HouseAccess} onLogout={() => setRole(null)} />;
  return <Login onLogin={setRole} />;
}
