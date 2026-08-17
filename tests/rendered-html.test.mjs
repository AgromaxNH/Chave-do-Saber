import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});

test("standardizes the corporate domain and presents the complete program total", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const usersRoute = await readFile(new URL("../app/api/users/route.ts", import.meta.url), "utf8");

  assert.equal(/@agromaxnh\.com(?!\.br)/.test(source), false);
  assert.match(source, /<strong>213<\/strong><span>entregas obrigatórias<\/span>/);
  assert.match(usersRoute, /email\.endsWith\("@agromaxnh\.com\.br"\)/);
});

test("professional profile keeps category details only in the lower sections", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.equal(source.includes("profile-source-summary"), false);
  assert.equal(source.includes('className="biography-info"'), false);
});

test("counts official CNHi completions and includes validated Sprint 1 header-backed items", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /completedCurrentAcademyTotalFromCatalog = currentAcademyTrainings/);
  assert.match(source, /usesValidatedSprintOneTotal/);
  assert.match(source, /Jonas dos Santos Monteiro/);
  assert.match(source, /Wesllyn Paulo Marques Ribeiro/);
  assert.match(source, /approvedCodes\.has\(training\.code\)/);
  assert.match(source, /Math\.min\(completedCurrentAcademyTotal, expectedCurrentTotals\.cnhi\)/);
});

test("exposes programming, reports, settings and guide modules", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /Cronograma/);
  assert.match(source, /Relatórios/);
  assert.match(source, /Configurações/);
  assert.match(source, /Guia do programa/);
  assert.match(source, /Aderência mensal/);
  assert.match(source, /Atrasado/);
  assert.match(source, /No prazo/);
});

test("keeps cronogram changes restricted to each house and auditable", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /A criação do cronograma é responsabilidade do acesso da respectiva casa/i);
  assert.match(source, /Somente visualização/);
  assert.match(source, /Histórico do cronograma/);
  assert.match(source, /Consulta dos registros realizados pelas casas/);
  assert.match(source, /Montar cronograma em lote/);
  assert.match(source, /Onboarding/);
  assert.match(source, /Atualização CNHi/);
});

test("shows assessments for one selected professional at a time", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /const \[assessmentProfessional, setAssessmentProfessional\]/);
  assert.match(source, /Selecione um profissional para consultar as notas e o histórico individual/);
  assert.match(source, /Profissional selecionado/);
  assert.match(source, /selectedAssessments/);
  assert.match(source, /selectedAssessmentHistory/);
  assert.doesNotMatch(source, /<th>Profissional<\/th><th>Casa<\/th><th>Sprint<\/th><th>TNA/);
});

test("keeps TNA as a single program-wide assessment", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const route = await readFile(new URL("../app/api/assessment-records/route.ts", import.meta.url), "utf8");

  assert.match(source, /A TNA é realizada e registrada uma única vez em todo o programa/);
  assert.match(source, /Esta nota vale para todos os Sprints/);
  assert.doesNotMatch(source, /<th>Sprint<\/th><th>TNA<\/th>/);
  assert.match(route, /payload\.sprint !== 1 && "tna_score" in payload\.scores/);
  assert.match(route, /CASE WHEN s\.sprint=1 THEN tna\.tna_score ELSE NULL END/);
});

test("saves and edits assessment scores with a visible audit trail", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const route = await readFile(new URL("../app/api/assessment-records/route.ts", import.meta.url), "utf8");

  assert.match(source, /Salvar nota da TNA/);
  assert.match(source, /Salvar edição da TNA/);
  assert.match(source, /Salvar notas/);
  assert.match(source, /Salvar edição/);
  assert.match(source, /Cadastro/);
  assert.match(source, /Valor anterior/);
  assert.match(source, /Novo valor/);
  assert.match(route, /INSERT INTO assessment_sprint_history/);
  assert.match(route, /change\.previous/);
  assert.match(route, /change\.value/);
});

test("offers all six report families in Excel and PDF", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  for (const title of [
    "Progresso dos profissionais",
    "Treinamentos pendentes",
    "Programação mensal",
    "Aderência mensal",
    "Documentos",
    "Relatório completo",
  ]) {
    assert.match(source, new RegExp(title));
  }
  assert.match(source, /Excel/);
  assert.match(source, /PDF/);
});

test("keeps the directorate report exclusive to the general administrator", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /Exclusivo · Administrador Geral/);
  assert.match(source, /active === "Report Quinzenal" \? <AdminBiweeklyReport/);
  assert.equal((source.match(/<AdminBiweeklyReport/g) || []).length, 1);
});

test("adds an administrator-only indicators dashboard", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(source, /active === "Indicadores" \? renderIndicators\(\)/);
  assert.match(source, /Profissionais por Sprint/);
  assert.match(source, /Comparativo por casa/);
  assert.match(source, /Detalhamento dos profissionais/);
  assert.match(source, /Todas as casas/);
  assert.equal((source.match(/renderIndicators\(\)/g) || []).length, 1);
});

test("generates the official directorate report with reusable professional photos", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  for (const requiredContent of [
    "Report Diretoria — Programa Chave do Saber",
    "NOSSA IDENTIDADE",
    "APROVEITAMENTO DE",
    "ENTRADA DO PROGRAMA",
    "CARGO ATUAL",
    "PROJETADO",
    "REALIZADO",
    "DESVIO",
    "OBRIGADO!",
  ]) {
    assert.match(source, new RegExp(requiredContent));
  }

  const expectedPhotos = [
    "joao-vitor.png",
    "roberth-farias.png",
    "jardel-lima.png",
    "gabryel-parente.png",
    "marcelo-vaz.png",
    "eduardo-pablo.png",
    "leonardo-pire.png",
    "leocarlos-silva.png",
    "danilo-souza.png",
    "fernando-almeida.png",
    "kaua-jander.png",
    "francisco-santos.png",
    "wesllyn-ribeiro.png",
    "jonas-monteiro.png",
  ];

  for (const photo of expectedPhotos) {
    await readFile(new URL(`../public/assets/report-diretoria/${photo}`, import.meta.url));
  }
});
