const PAPER_MODULES = [
  {
    title: 'Motivation',
    maxWidth: '1040px',
    figures: [
      {
        file: './assets/teaser.png',
        alt: 'Motivation figure',
        maxWidth: '960px',
        caption:
          'Conventional cascaded pipelines break down when future hand-object interactions must be synthesized from initial observations and target states: 2D-first generation introduces anatomical artifacts and spatial drift, while 3D-first generation often violates scene geometry. <strong>THREAD</strong> closes this gap by coupling heatmaps, contact cues, dense 3D rendering, and visual imagination in a unified loop.',
      },
    ],
  },
  {
    title: 'Method',
    maxWidth: '1040px',
    figures: [
      {
        file: './assets/method1.png',
        alt: 'Method overview',
        maxWidth: '960px',
        caption:
          'Overall framework of <strong>THREAD</strong>. A semantic-prior cold-start module predicts interaction heatmaps from the initial view and lifts them into 3D contact cues; the 2D branch synthesizes the target image and extracts spatial interaction priors; the 3D branch predicts point-cloud hand motion and converts it into parametric meshes through <strong>IK</strong>. Blue denotes the object, red the left hand, and green the right hand.',
      },
      {
        file: './assets/method2.png',
        alt: 'Method details',
        maxWidth: '920px',
        caption:
          'Detailed design of the dual-prior hotspot extraction and semantic inverse kinematics modules. The semantic-prior path predicts interaction and occlusion maps for cold start, the generative-prior path extracts spatial interaction heatmaps from the diffusion decoder, and the semantic anchor-based analytical <strong>IK</strong> pipeline recovers MANO parameters from predicted point clouds.',
      },
    ],
  },
  {
    title: 'Experiments',
    maxWidth: '1040px',
    figures: [
      {
        subtitle: 'Comparisons',
        file: './assets/main_results.png',
        alt: 'ARCTIC qualitative results',
        maxWidth: '980px',
        caption:
          'Qualitative results on the ARCTIC dataset. <strong>THREAD</strong> is compared with HOIDiff, a BimArt baseline, Afford-diff, and CosHand.',
      },
      {
        subtitle: 'Sequence Generation',
        file: './assets/seq_results.png',
        alt: 'Pose estimation comparison',
        maxWidth: '980px',
        caption:
          'Comparison of hand pose estimation and refinement strategies. From left to right: input RGB at <em>t0</em>, Direct-MANO, Ours-PC (Single), Ours-PC (Refine), PC-Fitting (Iter), ground truth, and target RGB at <em>t1</em>.',
      },
      {
        subtitle: 'Generalization to In-the-Wild Scenarios',
        file: './assets/wild_results.png',
        alt: 'WildO2 qualitative results',
        maxWidth: '980px',
        caption:
          'Qualitative results on the WildO2 dataset, showing joint 2D and 3D generation for in-the-wild interactions with a box and an iron rod.',
      },
      {
        type: 'slot',
        slotId: 'ik-table-root',
        subtitle: 'IK Ablation',
        maxWidth: '100%',
        caption:
          'Qualitative comparison of different hand pose estimation and refinement strategies, where <strong>PC</strong> means Point Cloud. From left to right: (a) Input RGB at <em>t0</em>, (b) Direct-MANO: direct MANO parameter prediction, (c) Ours-PC (Single): single-step analytical IK from semantic point clouds, (d) Ours-PC (Refine): refinement based on single-step initialization, (e) PC-Fitting (Iter): iterative optimization without single-step initialization, (f) Ground Truth (GT), and (g) Target RGB at <em>t1</em>.',
      },
    ],
  },
];

function createImageLink(url, alt) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'paper-figure-media';

  const img = document.createElement('img');
  img.src = url;
  img.alt = alt;
  link.appendChild(img);

  return link;
}

function createFigure(figure) {
  const article = document.createElement('article');
  article.className = 'paper-figure';

  if (figure.subtitle) {
    const subtitle = document.createElement('h4');
    subtitle.className = 'paper-figure-subtitle';
    subtitle.textContent = figure.subtitle;
    article.appendChild(subtitle);
  }

  const frame = document.createElement('div');
  frame.className = 'paper-figure-frame';
  if (figure.maxWidth) {
    frame.style.maxWidth = figure.maxWidth;
  }

  const media = figure.type === 'slot'
    ? Object.assign(document.createElement('div'), { id: figure.slotId, className: 'paper-figure-slot' })
    : createImageLink(figure.file, figure.alt);

  const caption = document.createElement('p');
  caption.className = 'paper-figure-caption';
  caption.innerHTML = figure.caption;

  frame.append(media, caption);
  article.append(frame);
  return article;
}

function renderPaperFigures(rootId, modules) {
  const root = document.getElementById(rootId);
  if (!root) {
    return;
  }

  const moduleList = document.createElement('div');
  moduleList.className = 'paper-module-list';

  modules.forEach((module) => {
    const section = document.createElement('section');
    section.className = 'paper-module';
    if (module.maxWidth) {
      section.style.maxWidth = module.maxWidth;
    }

    const title = document.createElement('h3');
    title.className = 'paper-module-title';
    title.textContent = module.title;

    const frame = document.createElement('div');
    frame.className = 'paper-module-frame';

    const figureList = document.createElement('div');
    figureList.className = 'paper-figure-list';
    module.figures.forEach((figure) => {
      figureList.appendChild(createFigure(figure));
    });

    frame.appendChild(figureList);
    section.append(title, frame);
    moduleList.appendChild(section);
  });

  root.replaceChildren(moduleList);
}

window.addEventListener('DOMContentLoaded', () => {
  renderPaperFigures('png-modules-root', PAPER_MODULES);
});
