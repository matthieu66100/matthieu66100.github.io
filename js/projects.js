let projets = [];

async function chargerProjets() {
  try {
    const response = await fetch('../data/projects.json');
    projets = await response.json();
    remplirFiltre(projets);
    appliquerFiltre();
  } catch (error) {
    console.error('Erreur:', error);
    document.getElementById('projets-container').innerHTML =
      '<div class="alert alert-danger">Erreur de chargement des projets</div>';
  }
}

function estRenseigne(valeur) {
  return typeof valeur === 'string' && valeur.trim() !== '' && valeur.trim() !== '...';
}

function normaliserUrl(url) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

const TYPES = [
  { valeur: 'personnel', libelle: 'Personnel', motCle: 'perso' },
  { valeur: 'professionnel', libelle: 'Professionnel', motCle: 'profes' },
  { valeur: 'scolaire', libelle: 'Scolaire', motCle: 'scolaire' }
];

function aLeType(projet, type) {
  const motCle = TYPES.find(t => t.valeur === type)?.motCle;
  return Boolean(motCle) && (projet.type || '').toLowerCase().includes(motCle);
}

function aUnLien(projet) {
  return estRenseigne(projet.github) || estRenseigne(projet.liens);
}

function correspondAuFiltre(projet, filtre) {
  const [categorie, valeur] = filtre.split(':');
  switch (categorie) {
    case 'type': return aLeType(projet, valeur);
    case 'tech': return projet.technologies.includes(valeur);
    case 'lien': return aUnLien(projet);
    default: return true;
  }
}

function creerOption(valeur, libelle, nombre) {
  const option = document.createElement('option');
  option.value = valeur;
  option.textContent = `${libelle} (${nombre})`;
  return option;
}

function creerGroupe(libelle, options) {
  const groupe = document.createElement('optgroup');
  groupe.label = libelle;
  options.forEach(option => groupe.appendChild(option));
  return groupe;
}

function remplirFiltre(projets) {
  const select = document.getElementById('projets-filtre');
  const compter = filtre => projets.filter(p => correspondAuFiltre(p, filtre)).length;

  const optionsType = TYPES
    .map(t => creerOption(`type:${t.valeur}`, t.libelle, compter(`type:${t.valeur}`)));

  const technologies = [...new Set(projets.flatMap(p => p.technologies))]
    .filter(estRenseigne)
    .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
  const optionsTech = technologies
    .map(tech => creerOption(`tech:${tech}`, tech, compter(`tech:${tech}`)));

  const optionsLien = [creerOption('lien:oui', 'GitHub ou site web', compter('lien:oui'))];

  select.appendChild(creerGroupe('Type', optionsType));
  select.appendChild(creerGroupe('Techno', optionsTech));
  select.appendChild(creerGroupe('Liens', optionsLien));

  select.addEventListener('change', appliquerFiltre);
}

function appliquerFiltre() {
  const filtre = document.getElementById('projets-filtre').value;
  const resultats = projets.filter(p => correspondAuFiltre(p, filtre));

  afficherProjets(resultats);

  const n = resultats.length;
  document.getElementById('projets-compteur').textContent =
    `${n} projet${n > 1 ? 's' : ''} affiché${n > 1 ? 's' : ''}`;
}

function afficherProjets(projets) {
  const container = document.getElementById('projets-container');
  container.innerHTML = '';

  if (projets.length === 0) {
    container.innerHTML = '<p class="text-muted">Aucun projet ne correspond à ce filtre.</p>';
    return;
  }

  projets.forEach(projet => {
    const col = document.createElement('div');
    col.className = 'col';

    col.innerHTML = `
      <div class="card h-100 shadow-sm">
        <img src="${projet.image}" class="card-img-top" alt="${projet.titre}" style="height: 200px; object-fit: cover;">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${projet.titre}</h5>
          <p class="card-text">${projet.description}</p>
          <div class="mb-3">
            ${projet.technologies.map(tech =>
              `<span class="badge bg-primary me-1">${tech}</span>`
            ).join('')}
          </div>
          <div class="mt-auto">
            <button type="button" class="btn btn-primary btn-sm me-2" data-bs-toggle="modal" data-bs-target="#projetModal" data-projet-id="${projet.id}">
              <i class="bi bi-eye"></i> Voir le projet
            </button>
            ${estRenseigne(projet.github) ?
              `<a href="${projet.github}" class="btn btn-outline-secondary btn-sm" target="_blank" rel="noopener">
                <i class="bi bi-github"></i> GitHub
              </a>` : ''
            }
          </div>
        </div>
      </div>
    `;

    container.appendChild(col);
  });
}

function genererGalerie(projet) {
  const images = (projet.images_galerie || []).filter(estRenseigne);

  if (images.length === 0) {
    return `<img src="${projet.image}" class="projet-image-unique mb-4" alt="${projet.titre}">`;
  }

  if (images.length === 1) {
    return `<img src="${images[0]}" class="projet-image-unique mb-4" alt="${projet.titre}">`;
  }

  const carouselId = `carousel-projet-${projet.id}`;
  return `
    <div id="${carouselId}" class="carousel slide projet-carousel mb-4">
      <div class="carousel-indicators">
        ${images.map((_, i) => `
          <button type="button" data-bs-target="#${carouselId}" data-bs-slide-to="${i}"
            ${i === 0 ? 'class="active" aria-current="true"' : ''} aria-label="Image ${i + 1}"></button>
        `).join('')}
      </div>
      <div class="carousel-inner">
        ${images.map((img, i) => `
          <div class="carousel-item ${i === 0 ? 'active' : ''}">
            <img src="${img}" class="d-block" alt="${projet.titre} - image ${i + 1}">
          </div>
        `).join('')}
      </div>
      <button class="carousel-control-prev" type="button" data-bs-target="#${carouselId}" data-bs-slide="prev">
        <span class="carousel-control-prev-icon" aria-hidden="true"></span>
        <span class="visually-hidden">Précédent</span>
      </button>
      <button class="carousel-control-next" type="button" data-bs-target="#${carouselId}" data-bs-slide="next">
        <span class="carousel-control-next-icon" aria-hidden="true"></span>
        <span class="visually-hidden">Suivant</span>
      </button>
    </div>
  `;
}

function remplirModal(projet) {
  document.getElementById('projetModalLabel').textContent = projet.titre;

  const meta = [
    estRenseigne(projet.type) ? `<span class="badge bg-secondary"><i class="bi bi-tag"></i> ${projet.type}</span>` : '',
    estRenseigne(projet.date) ? `<span class="badge bg-secondary"><i class="bi bi-calendar"></i> ${projet.date}</span>` : '',
    estRenseigne(projet.entreprise) ? `<span class="badge bg-secondary"><i class="bi bi-building"></i> ${projet.entreprise}</span>` : ''
  ].join(' ');

  const objectifs = (projet.objectifs || []).filter(estRenseigne);
  const details = estRenseigne(projet.details) ? projet.details : projet.description;

  document.getElementById('projetModalBody').innerHTML = `
    ${genererGalerie(projet)}
    <div class="d-flex flex-wrap gap-2 mb-3">${meta}</div>
    <h6 class="fw-bold">Description</h6>
    <p>${details}</p>
    ${objectifs.length ? `
      <h6 class="fw-bold mt-4">Objectifs</h6>
      <ul class="projet-objectifs">
        ${objectifs.map(obj => `<li>${obj}</li>`).join('')}
      </ul>
    ` : ''}
    <h6 class="fw-bold mt-4">Technologies</h6>
    <div>
      ${projet.technologies.map(tech => `<span class="badge bg-primary me-1 mb-1">${tech}</span>`).join('')}
    </div>
  `;

  document.getElementById('projetModalFooter').innerHTML = `
    ${estRenseigne(projet.liens) ? `
      <a href="${normaliserUrl(projet.liens)}" class="btn btn-outline-primary" target="_blank" rel="noopener">
        <i class="bi bi-box-arrow-up-right"></i> Voir en ligne
      </a>` : ''}
    ${estRenseigne(projet.github) ? `
      <a href="${projet.github}" class="btn btn-outline-secondary" target="_blank" rel="noopener">
        <i class="bi bi-github"></i> GitHub
      </a>` : ''}
    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fermer</button>
  `;
}

// Charger au démarrage
document.addEventListener('DOMContentLoaded', () => {
  chargerProjets();

  document.getElementById('projetModal').addEventListener('show.bs.modal', event => {
    const id = Number(event.relatedTarget?.dataset.projetId);
    const projet = projets.find(p => p.id === id);
    if (projet) remplirModal(projet);
  });
});
