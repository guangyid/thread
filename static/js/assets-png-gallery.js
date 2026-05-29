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
          'Future hand-object interaction prediction requires the target image, hand pose, and object geometry to remain consistent with one another. Existing pipelines often emphasize either 2D appearance or 3D reconstruction, which can lead to mismatched contacts, unstable hand geometry, or weak image-geometry alignment. <strong>THREAD</strong> addresses this setting by jointly modeling interaction heatmaps, contact cues, image synthesis, and 3D hand-object reconstruction.',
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
          'Overview of <strong>THREAD</strong>. Given an input observation and a target state, the model predicts interaction heatmaps, lifts them to 3D contact cues, synthesizes the target image, and recovers hand meshes through IK. Blue denotes the object, red the left hand, and green the right hand.',
      },
      {
        file: './assets/method2.png',
        alt: 'Method details',
        maxWidth: '920px',
        caption:
          'Details of the hotspot extraction and inverse kinematics modules. The semantic-prior branch predicts interaction and occlusion cues from the input, the generative-prior branch extracts spatial cues from the generated image, and the <strong>IK</strong> module converts predicted point clouds into MANO parameters.',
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
          'Examples on the ARCTIC dataset, comparing <strong>THREAD</strong> with HOIDiff, BimArt, Afford-diff, and CosHand in both generated appearance and recovered hand-object structure.',
      },
      {
        type: 'slot',
        slotId: 'ik-table-root',
        subtitle: 'IK Ablation',
        maxWidth: '100%',
        caption:
          'Comparison of different hand pose estimation and refinement strategies, where <strong>PC</strong> means Point Cloud. From left to right: (a) Input RGB at <em>t0</em>, (b) Target RGB at <em>t1</em>, (c) <code>Direct MANO</code>: direct MANO parameter prediction, (d) <code>Ours-PC (Single)</code>: single-step analytical IK from semantic point clouds, (e) <code>Ours-PC (Refine)</code>: refinement based on single-step initialization, (f) <code>PC-Fitting (Iter)</code>: iterative optimization without single-step initialization, and (g) <code>GT HOI</code>: ground-truth hand-object interaction mesh.',
      },
      {
        subtitle: 'Sequence Generation',
        file: './assets/seq_results.png',
        alt: 'Pose estimation comparison',
        maxWidth: '980px',
        caption:
          'Sequence generation on ARCTIC. These examples are produced by recursively chaining multiple predicted two-frame transitions, yielding longer hand-object interaction sequences.',
      },
      {
        subtitle: 'Generalization to In-the-Wild Scenarios',
        file: './assets/wild_results.png',
        alt: 'WildO2 qualitative results',
        maxWidth: '980px',
        caption:
          'Results on WildO2, illustrating joint 2D and 3D generation for in-the-wild hand-object interactions beyond the ARCTIC setting.',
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
