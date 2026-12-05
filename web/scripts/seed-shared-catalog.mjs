import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  createSupabaseDatabaseClient,
  loadLocalEnvironmentFiles,
} from "./check-supabase-connection.mjs";

const REVIEWER = "MedicalTrack Data Inventory Seed";

const SOURCES = [
  {
    slug: "pmdc",
    authorityName: "Pakistan Medical & Dental Council (PMDC)",
    domain: "pmdc.pk",
    baseUrl: "https://www.pmdc.pk/",
  },
  {
    slug: "cpsp",
    authorityName: "College of Physicians and Surgeons Pakistan (CPSP)",
    domain: "cpsp.edu.pk",
    baseUrl: "https://www.cpsp.edu.pk/",
  },
  {
    slug: "prp-punjab",
    authorityName: "Punjab Residency Program (SHC&MED)",
    domain: "prp.phf.gop.pk",
    baseUrl: "https://prp.phf.gop.pk/",
  },
  {
    slug: "uhs",
    authorityName: "University of Health Sciences (UHS)",
    domain: "uhs.edu.pk",
    baseUrl: "https://www.uhs.edu.pk/",
  },
  {
    slug: "nums",
    authorityName: "National University of Medical Sciences (NUMS)",
    domain: "numspak.edu.pk",
    baseUrl: "https://www.numspak.edu.pk/",
  },
  {
    slug: "usmle",
    authorityName: "USMLE / NBME / FSMB",
    domain: "usmle.org",
    baseUrl: "https://www.usmle.org/",
  },
  {
    slug: "mrcp-uk",
    authorityName: "MRCP(UK) Federation",
    domain: "mrcpuk.org",
    baseUrl: "https://www.mrcpuk.org/",
  },
  {
    slug: "gmc-uk",
    authorityName: "General Medical Council (GMC)",
    domain: "gmc-uk.org",
    baseUrl: "https://www.gmc-uk.org/",
  },
  {
    slug: "amc",
    authorityName: "Australian Medical Council (AMC)",
    domain: "amc.org.au",
    baseUrl: "https://www.amc.org.au/",
  },
  {
    slug: "dha",
    authorityName: "Dubai Health Authority (DHA)",
    domain: "dha.gov.ae",
    baseUrl: "https://www.dha.gov.ae/",
  },
];

const EXAMS = [
  {
    code: "MBBS",
    title: "MBBS Curriculum & Professional Examinations",
    category: "Pakistan undergraduate",
    level: "Undergraduate",
    summary:
      "One PMDC-approved national curriculum across the five-year MBBS degree; affiliating universities map delivery order and conduct professional examinations.",
    sourceSlug: "pmdc",
    sourceUrl: "https://www.pmdc.pk/",
  },
  {
    code: "BDS",
    title: "BDS Curriculum & Professional Examinations",
    category: "Pakistan undergraduate",
    level: "Undergraduate",
    summary:
      "One PMDC-approved national curriculum for Pakistani BDS programmes; universities map teaching order and run professional examinations.",
    sourceSlug: "pmdc",
    sourceUrl: "https://www.pmdc.pk/",
  },
  {
    code: "NRE",
    title: "National Registration Examination (NRE)",
    category: "Pakistan licensing",
    level: "Licensing",
    summary:
      "NRE Step-I and Step-II clinical skills licensing route for eligible foreign medical and dental graduates seeking Pakistani registration under current PMDC rules.",
    sourceSlug: "pmdc",
    sourceUrl: "https://www.pmdc.pk/",
  },
  {
    code: "FCPS_PART_1",
    title: "FCPS Part-I",
    category: "Pakistan postgraduate",
    level: "Postgraduate entry examination",
    summary:
      "CPSP entry examination before specialty fellowship training. Always verify current specialty groups, eligibility, dates, and official syllabus on the CPSP portal.",
    sourceSlug: "cpsp",
    sourceUrl: "https://www.cpsp.edu.pk/",
  },
  {
    code: "IMM",
    title: "Intermediate Module (IMM)",
    category: "Pakistan postgraduate",
    level: "Mid-residency assessment",
    summary:
      "CPSP mid-residency assessment following core training in prescribed programmes, progressing toward advanced training and FCPS Part-II.",
    sourceSlug: "cpsp",
    sourceUrl: "https://www.cpsp.edu.pk/",
  },
  {
    code: "FCPS_PART_2",
    title: "FCPS Part-II",
    category: "Pakistan postgraduate",
    level: "Postgraduate exit examination",
    summary:
      "CPSP exit fellowship examination with specialty-specific written and clinical components following required residency milestones.",
    sourceSlug: "cpsp",
    sourceUrl: "https://www.cpsp.edu.pk/",
  },
  {
    code: "MCPS",
    title: "MCPS",
    category: "Pakistan postgraduate",
    level: "Postgraduate membership examination",
    summary:
      "CPSP postgraduate membership examination route; training duration, standing, and format depend on the specific discipline prospectus.",
    sourceSlug: "cpsp",
    sourceUrl: "https://www.cpsp.edu.pk/",
  },
  {
    code: "MD_MS",
    title: "MD / MS",
    category: "Pakistan postgraduate",
    level: "University postgraduate degree",
    summary:
      "Recognised university/DAI postgraduate clinical degree programmes (e.g. UHS, NUMS) under PMDC recognition rules; admission and exams are university-specific.",
    sourceSlug: "uhs",
    sourceUrl: "https://www.uhs.edu.pk/",
  },
  {
    code: "USMLE_STEP_1",
    title: "USMLE Step 1",
    category: "International",
    level: "US medical licensure sequence",
    summary:
      "Foundational medical sciences step in the USMLE sequence (Step 1, Step 2 CK, Step 3); IMG eligibility depends on current ECFMG/Intealth requirements.",
    sourceSlug: "usmle",
    sourceUrl: "https://www.usmle.org/step-exams",
  },
  {
    code: "USMLE_STEP_2_CK",
    title: "USMLE Step 2 CK",
    category: "International",
    level: "US medical licensure sequence",
    summary:
      "Clinical knowledge step within the USMLE sequence assessing application of medical knowledge and clinical science for supervised practice.",
    sourceSlug: "usmle",
    sourceUrl: "https://www.usmle.org/step-exams",
  },
  {
    code: "MRCP_UK",
    title: "MRCP(UK)",
    category: "International",
    level: "UK postgraduate physician diploma",
    summary:
      "Three-part UK postgraduate physician diploma (Part 1, Part 2 Written, and Part 2 Clinical PACES) governed by the MRCP(UK) Federation.",
    sourceSlug: "mrcp-uk",
    sourceUrl: "https://www.mrcpuk.org/",
  },
  {
    code: "PLAB",
    title: "PLAB (Parts 1 & 2)",
    category: "International",
    level: "UK medical registration assessment",
    summary:
      "UK General Medical Council registration assessment (PLAB 1 written MCQ and PLAB 2 clinical OSCE) for international medical graduates.",
    sourceSlug: "gmc-uk",
    sourceUrl: "https://www.gmc-uk.org/",
  },
  {
    code: "AMC_CAT",
    title: "AMC CAT MCQ & Clinical",
    category: "International",
    level: "Australian IMG standard pathway",
    summary:
      "Australian Medical Council standard pathway consisting of the AMC CAT MCQ examination followed by AMC Clinical or accredited workplace-based assessment.",
    sourceSlug: "amc",
    sourceUrl: "https://www.amc.org.au/pathways/standard-pathway",
  },
  {
    code: "DHA",
    title: "Dubai DHA Professional Assessment",
    category: "International",
    level: "Dubai healthcare licensure",
    summary:
      "Dubai Health Authority licensure route involving self-assessment, primary source verification (PSV), and required professional assessment.",
    sourceSlug: "dha",
    sourceUrl: "https://www.dha.gov.ae/",
  },
];

const OFFICIAL_UPDATES = [
  {
    examCode: "FCPS_PART_1",
    sourceSlug: "cpsp",
    title: "CPSP Examination Guidelines & Schedules Portal",
    summary:
      "Check official CPSP examination guidelines, induction schedules, fee notices, and e-portal announcements directly on cpsp.edu.pk.",
    officialUrl: "https://www.cpsp.edu.pk/",
  },
  {
    examCode: "MD_MS",
    sourceSlug: "prp-punjab",
    title: "Punjab Residency Program (PRP) Induction & Policy Notices",
    summary:
      "Official Punjab SHC&MED residency induction policies, merit criteria, and merit list announcements are published on prp.phf.gop.pk.",
    officialUrl: "https://prp.phf.gop.pk/",
  },
  {
    examCode: "NRE",
    sourceSlug: "pmdc",
    title: "PMDC Regulations & National Registration Examination (NRE) Notices",
    summary:
      "Verify official PMDC registration rules, recognised qualifications, and NRE public announcements on pmdc.pk.",
    officialUrl: "https://www.pmdc.pk/",
  },
  {
    examCode: "USMLE_STEP_1",
    sourceSlug: "usmle",
    title: "USMLE Step Exams & Bulletin of Information",
    summary:
      "Review current USMLE Step 1 and Step 2 CK content outlines, eligibility rules, and scheduling updates on usmle.org.",
    officialUrl: "https://www.usmle.org/step-exams",
  },
  {
    examCode: "PLAB",
    sourceSlug: "gmc-uk",
    title: "GMC PLAB Registration & Assessment Guidance",
    summary:
      "Check current PLAB 1 / PLAB 2 booking windows, UKMLA transition notes, and GMC registration rules on gmc-uk.org.",
    officialUrl: "https://www.gmc-uk.org/",
  },
];

const SAMPLE_PAPERS = [
  {
    examCode: "FCPS_PART_1",
    title: "CPSP Official Examination Guidelines & Format Overview",
    paperKind: "official_blueprint",
    sourceUrl: "https://www.cpsp.edu.pk/",
    yearLabel: "Current",
  },
  {
    examCode: "USMLE_STEP_1",
    title: "USMLE Step 1 Content Outline & Official Sample Materials",
    paperKind: "official_sample",
    sourceUrl: "https://www.usmle.org/prepare-your-exam",
    yearLabel: "Current",
  },
  {
    examCode: "USMLE_STEP_2_CK",
    title: "USMLE Step 2 CK Content Outline & Official Sample Materials",
    paperKind: "official_sample",
    sourceUrl: "https://www.usmle.org/prepare-your-exam",
    yearLabel: "Current",
  },
  {
    examCode: "MRCP_UK",
    title: "MRCP(UK) Part 1, Part 2 & PACES Sample Questions & Format",
    paperKind: "official_sample",
    sourceUrl: "https://www.mrcpuk.org/mrcpuk-examinations",
    yearLabel: "Current",
  },
  {
    examCode: "PLAB",
    title: "GMC PLAB 1 Blueprint & PLAB 2 OSCE Assessment Guide",
    paperKind: "ospe_guide",
    sourceUrl: "https://www.gmc-uk.org/registration-and-licensing/join-the-register/plab",
    yearLabel: "Current",
  },
  {
    examCode: "AMC_CAT",
    title: "AMC CAT MCQ & Clinical Examination Official Specifications",
    paperKind: "official_blueprint",
    sourceUrl: "https://www.amc.org.au/assessment/",
    yearLabel: "Current",
  },
];

async function main() {
  await loadLocalEnvironmentFiles();
  const client = createSupabaseDatabaseClient();
  let connected = false;

  try {
    await client.connect();
    connected = true;
    await client.query("BEGIN");
    const now = Date.now();

    const sourceIdBySlug = new Map();
    for (const s of SOURCES) {
      const res = await client.query(
        `INSERT INTO public.sources (
           slug, authority_name, domain, source_type, base_url,
           publication_status, reviewed_by, reviewed_at_ms, created_at_ms, updated_at_ms
         ) VALUES ($1, $2, $3, 'official_primary', $4, 'published', $5, $6, $6, $6)
         ON CONFLICT (slug) DO UPDATE SET
           authority_name = EXCLUDED.authority_name,
           domain = EXCLUDED.domain,
           base_url = EXCLUDED.base_url,
           publication_status = 'published',
           reviewed_by = EXCLUDED.reviewed_by,
           reviewed_at_ms = EXCLUDED.reviewed_at_ms,
           updated_at_ms = EXCLUDED.updated_at_ms
         RETURNING id`,
        [s.slug, s.authorityName, s.domain, s.baseUrl, REVIEWER, now],
      );
      sourceIdBySlug.set(s.slug, res.rows[0].id);
    }

    const examIdByCode = new Map();
    for (const e of EXAMS) {
      const sourceId = sourceIdBySlug.get(e.sourceSlug);
      const res = await client.query(
        `INSERT INTO public.exams (
           code, title, category, level, summary, source_id, source_url,
           source_type, publication_status, version, reviewed_by, reviewed_at_ms,
           created_at_ms, updated_at_ms
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'official_primary', 'published', '2026.1', $8, $9, $9, $9)
         ON CONFLICT (code) DO UPDATE SET
           title = EXCLUDED.title,
           category = EXCLUDED.category,
           level = EXCLUDED.level,
           summary = EXCLUDED.summary,
           source_id = EXCLUDED.source_id,
           source_url = EXCLUDED.source_url,
           publication_status = 'published',
           reviewed_by = EXCLUDED.reviewed_by,
           reviewed_at_ms = EXCLUDED.reviewed_at_ms,
           updated_at_ms = EXCLUDED.updated_at_ms
         RETURNING id`,
        [e.code, e.title, e.category, e.level, e.summary, sourceId, e.sourceUrl, REVIEWER, now],
      );
      examIdByCode.set(e.code, res.rows[0].id);
    }

    let insertedUpdates = 0;
    for (const u of OFFICIAL_UPDATES) {
      const existing = await client.query(
        "SELECT id FROM public.official_updates WHERE title = $1 LIMIT 1",
        [u.title],
      );
      if (existing.rowCount === 0) {
        await client.query(
          `INSERT INTO public.official_updates (
             exam_id, source_id, title, summary, official_url, published_date,
             publication_status, reviewed_by, reviewed_at_ms, created_at_ms
           ) VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, 'published', $6, $7, $7)`,
          [
            examIdByCode.get(u.examCode) ?? null,
            sourceIdBySlug.get(u.sourceSlug),
            u.title,
            u.summary,
            u.officialUrl,
            REVIEWER,
            now,
          ],
        );
        insertedUpdates += 1;
      }
    }

    let insertedPapers = 0;
    for (const p of SAMPLE_PAPERS) {
      const existing = await client.query(
        "SELECT id FROM public.sample_papers WHERE exam_code = $1 AND title = $2 LIMIT 1",
        [p.examCode, p.title],
      );
      if (existing.rowCount === 0) {
        await client.query(
          `INSERT INTO public.sample_papers (
             exam_id, exam_code, title, paper_kind, source_type, source_url,
             year_label, publication_status, reviewed_by, reviewed_at_ms, created_at_ms
           ) VALUES ($1, $2, $3, $4, 'official_primary', $5, $6, 'published', $7, $8, $8)`,
          [
            examIdByCode.get(p.examCode) ?? null,
            p.examCode,
            p.title,
            p.paperKind,
            p.sourceUrl,
            p.yearLabel,
            REVIEWER,
            now,
          ],
        );
        insertedPapers += 1;
      }
    }

    await client.query("COMMIT");
    console.log(
      JSON.stringify(
        {
          seeded: true,
          sources: SOURCES.length,
          exams: EXAMS.length,
          insertedUpdates,
          insertedPapers,
        },
        null,
        2,
      ),
    );
  } catch (error) {
    if (connected) {
      await client.query("ROLLBACK").catch(() => {});
    }
    throw error;
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
