# 수업공방

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated by the user: choose a maintainable static stack after inspecting the repository. The repository was empty on 2026-11-15. Use Node.js built-in modules to generate static HTML, with plain CSS and progressive JavaScript. No production dependencies or paid APIs. Host on GitHub Pages at /class_studio/.

## Users

Teachers finding teaching resources by subject and grade, and visitors reading about the teachers' shared work.

## Product Purpose

Make the workshop's teaching records findable through 1부 개념 기반 탐구학습 and 2부 교과융합. A lesson card leads to a unique resource page with author, overview and activities on the left and one unified vertical resource-button list on the right.

## Capabilities and Constraints

Public, no login. Part jump links, static lesson URLs, collection and introduction pages, keyboard and mobile access, useful empty and 404 states. No comments, visitor uploads, admin interface or AI features.

On 2026-12-09 the user authorized Google Analytics 4 for website visit statistics. Collect production page visits with advertising signals disabled, normalize page URLs without cache queries or fragments, and do not track local previews or other projects. A valid measurement ID must be configured before tracking is enabled.

On 2026-11-16 the user authorized publishing the five Part 1 lessons from the compiled HWPX: per-lesson reading pages, HWPX downloads and galleries of the images in 수업 장면. Part 2 and the whole collection remain in preparation. Do not invent missing resources or licenses. Verified lesson metadata may be published. The user confirmed two Part 2 projects and directed us to the Jeonbuk Education issue 71 manuscript: the Jagyeongnu science/history project and the constellation-myth history/science/art project. Grade 3 is cross-checked against the workshop's development-material leaflet.

## Brand Commitments

Korean educational-resource copy, modest descriptions of teachers studying and trying lessons together. Preserve the two-part structure. Avoid exaggerated claims, decorative gradients, shadows, badges and needless animation. Lesson cards are explicitly required; other sections need not be boxes.

## Evidence on Hand

PRD v0.2: https://app.notion.com/p/419acf57be0f818d9bcde9df4eec1b50 . Current user instructions override its proposals. Local compiled concept-based lesson manuscript confirms five lessons (science grades 1 and 3, mathematics grade 2, music grade 2, English grade 3). It is unfinished. November 8 variants exist, while the compilation was modified later on November 11; modification time alone does not establish finality. Source files and local paths are not shipped.

## Product Principles

- Find a lesson before reading long explanations.
- Show real availability, without fake download controls.
- Keep lesson data separate from rendering code.
- Publish only explicitly selected public assets.

## Accessibility & Inclusion

Mobile layout, keyboard navigation, visible focus, labeled controls, semantic headings, no forced motion.

## Latest user decisions · 2026-11-15

Use the actual workshop logo from the local logo folder. Always spell out 개념 기반 탐구학습, never the abbreviation. Remove search and all filters at the current scale. Delete promotional filler and shorten explanatory copy with humanizer-kr while preserving verified lesson facts. Use Collective Gallery as a design reference: a full-viewport, people-free workshop image, generated with the available built-in imagegen tool, with quiet navigation and generous spacing. The tool exposes no model-version selector; do not claim a specific image model version.

The latest refinement uses a brown rendition of the actual logo, a translucent fixed header with navigation ordered 소개 → 수업자료 → 자료집, and a persistent bottom-right HOME link. The introduction keeps only the workshop description; usage/source sections and the image-generation label are removed from that page. Image provenance stays in repository documentation, and lesson-level sources remain with each lesson.

Remove the lesson URL-copy controls and the duplicate hero browse button. Use the actual workshop pen symbol as the browser favicon, in the same brown as the header logo.

Latest explicit user copy: the logo caption reads 교단지원 자료개발 교육연구회. Center the exact slogan on the homepage: 장인이 정성껏 물건을 만들 듯, 선생님들이 모여 정성스럽게 수업 자료를 빚어내는 공간. This requested slogan supersedes the earlier no-slogan direction; do not add other promotional copy.

The user removed the lesson-level 출처·이용 안내 block and its unconfirmed usage placeholder. Manuscripts used for editorial verification are internal evidence, not the provenance of the eventual downloadable teaching resources. Preserve verification records without displaying them as public attribution.

## Resource publication · 2026-11-16

Publish the five Part 1 lessons from the explicitly selected compilation. Each lesson has 지도안 바로 보기, 지도안 hwpx 다운받기 and 수업 사진. Reading and gallery pages return directly to the owning lesson. The reading view uses paginated images rendered from the HWPX via Hancom PDF so it works without a browser PDF plugin; the original PDF remains available. Galleries support enlargement, previous/next, arrow keys and Escape. The two exact user-supplied Padlet links belong to pressure-and-weather. Keep future PPT, student-work files and external resources in the catalog, without adding an upload/admin service.

## Compact lesson layout · 2026-11-16

Keep subject, grade and lesson title on one line when they fit. The desktop lesson view has two columns: author/overview/activities on the left, all reading/download/gallery/external links on the right. Use identical button styling with no visible 수업 자료 or 함께 쓰는 자료 headings. Label the primary actions 지도안 바로 보기, 지도안 다운받기, 수업 사진 보기. Keep spacing compact. Narrow screens stack the resource actions above the overview.

Resource icons follow destination type: right arrow for an internal viewer, download icon for a file download, chain-link icon for an external URL.

The homepage is a single non-scrolling hero screen. Introduction (/about/), lesson library (/library/) and collection (/collection/) are independent pages reached through the top navigation. The home has no footer, lesson sections or floating HOME link. This decision supersedes the earlier scroll-through homepage.

The desktop Part 1 library shows five compact cards in one row (above 1050px). Remove the repeated 자료 공개/자료 보기 card footer. Whole cards are links with a pointer cursor, directional icon, tinted background, stronger border and subtle lift on hover/focus; respect reduced motion. Smaller screens reflow to three or one column.

## Student face redaction · 2026-11-16

The user requires mosaics over visible student faces in classroom photos. Preserve existing adequate mosaics, add redaction to unmasked/weakly blurred frontal or profile faces, and keep gallery, HWPX, PDF and reading-page versions consistent. Publish the processed assets under fresh URLs. Do not republish unredacted originals from the local manuscript.

## Student identifier redaction and compilation · 2026-11-16

The user also requires names and student IDs in classroom photos and student work to be obscured, including copies inside lesson-plan images and the original compiled HWPX. Nine identified mathematics images now use opaque redaction over 23 identifier regions; preserve equations, student reasoning, teacher authors and blank template fields. The original compilation was updated with these nine identifier images plus the six previously face-redacted images, with a verified pre-edit backup in its sibling 원본 백업 directory. Never reimport unredacted student identifiers.

## Revised force lesson and supplemental work · 2026-11-16

The teacher's revised HWPX supersedes the force lesson's twelve stage labels across lessons 1–4. Update the original compilation and website HWPX/PDF/reading images while retaining the existing compilation typography and all privacy-processed binary images. Keep the fourth lesson's title, goal and activity table together on its own page. The source compilation is now 45 pages and the standalone lesson is 7 pages. Back up the compilation before replacement.

Publish the four supplied student-work images in one gallery reached through a single 학생 산출물 보기 button: card classification (lesson 2), force expression (lesson 3), Frayer model (lesson 4), and final assessment. Reuse the classroom photo gallery layout, enlargement, previous/next navigation, keyboard controls and back links. The four separate resource buttons are superseded by this gallery; retain existing individual viewer URLs. Use the same vertical action list and arrow icon as other internal viewers. Add the exact three force-detective Vercel webapps as external chain-link buttons, matched to lessons 1–3. Hide student identification in the new screenshots; preserve answers and diagrams.

## Floating back link and compact header · 2026-11-16

Every page except home uses one fixed lower-left 뒤로 가기 link, styled like the lower-right HOME capsule. Viewers return to their owning lesson, lesson details return to the appropriate library part, and introduction/library/collection return home. The 404 back link returns to the library. Remove duplicate back/list links from document flow. Respect safe-area bottom spacing, focus indicators and reduced-motion settings.

Place the exact brand caption 교단지원 자료개발 교육연구회 above the logo letters, to the right of the pen. Match its horizontal extent to the logo lettering, and align the pen's bottom with the lettering's bottom. Keep the original PNG and the proportions of each separately masked component. Use a 240px logo and 96px minimum header height on desktop; a 208px logo and 128px minimum header height on mobile. Anchor the header to viewport coordinates so appearing/disappearing page scrollbars do not shift the logo or navigation. Keep the single-screen homepage and all menu destinations.

Place author credits after the overview and activities, labeled 작성자. Lee Sol's displayed credit is 전주양현중학교 이솔. Remove the library-wide 일부 수업과 전체 자료집은 자료를 준비하고 있습니다 notice; keep genuine unavailable-resource states on their own pages.

## Organization name in teaching documents · 2026-11-16

The correct unspaced document name is 교단지원자료개발교육연구회. It supersedes 교단지원교육자료개발연구회 in the source compilation, the five published HWPX/PDF lesson plans, their internal preview text/creator metadata, and all website reading-page images. Preserve every other text, layout and privacy-processed embedded image. Keep verified pre-edit source backups private and use fresh public file URLs for the corrected resources.
