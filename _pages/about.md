---
layout: profile
permalink: /
title: "Qianyi Liu"
excerpt: "Qianyi Liu studies landslide and flood susceptibility using geospatial AI, remote sensing, and hydrodynamic modeling at Stony Brook University."
redirect_from:
  - /about/
  - /about.html
---

{% assign author = site.author %}
{% assign terrain = site.data.study_maps.terrain %}
{% assign satellite = site.data.study_maps.satellite %}
{% assign region_sizes = '(max-width: 700px) 800px, (max-width: 1024px) 1000px, 100vw' %}
{% assign compact_region = '(max-width: 1024px)' %}
<header id="about-me" class="estuary" data-view="terrain">
  <picture>
    <source media="{{ compact_region }}" srcset="{% include region-srcset.html src=terrain.src compact=true %}" sizes="{{ region_sizes }}" data-lens-src="{{ terrain.src | relative_url }}">
    <img src="{{ terrain.src | relative_url }}" srcset="{% include region-srcset.html src=terrain.src %}" sizes="{{ region_sizes }}" width="{{ terrain.width }}" height="{{ terrain.height }}" fetchpriority="high" data-grid='{{ terrain | jsonify | escape }}' alt="{{ terrain.alt | escape }}">
  </picture>
  <picture class="satellite-cover">
    <source media="{{ compact_region }}" data-srcset="{% include region-srcset.html src=satellite.src compact=true %}" sizes="{{ region_sizes }}">
    <img class="satellite-image" width="{{ satellite.width }}" height="{{ satellite.height }}" data-src="{{ satellite.src | relative_url }}" data-srcset="{% include region-srcset.html src=satellite.src %}" sizes="{{ region_sizes }}" data-grid='{{ satellite | jsonify | escape }}' alt="{{ satellite.alt | escape }}" hidden>
  </picture>
  <div class="measure cover-inner">
    <h1>{{ author.name }}</h1>
    <p class="role">{{ author.bio }}</p>
    <p class="institution">{{ author.employer }}</p>
    <p class="fields">I use geospatial AI and remote sensing to map where landslides and floods are most likely.</p>
    <div class="cover-actions">
      <a class="cover-papers" href="#publications">View papers {% include academic-icon.html name="arrow-right" %}</a>
      <button class="ask-launch" type="button" aria-haspopup="dialog" aria-controls="research-qa" hidden>{% include academic-icon.html name="message-circle" %}<span>Research Q&amp;A</span></button>
    </div>
  </div>
  <div class="view-strip"><div class="measure view-row">
    <div class="view-site">
      {% for entry in site.data.study_maps %}
        {% assign map = entry[1] %}
        <div data-credit="{{ entry[0] }}"{% unless entry[0] == 'terrain' %} hidden{% endunless %}>
          <a class="study-link" href="#{{ map.anchor }}" aria-label="{{ map.place | escape }}: {{ map.label }}">{% include academic-icon.html name="map-pin" %}{{ map.place | escape }} <span>{{ map.label }}</span>{% include academic-icon.html name="arrow-right" %}</a>
          <a class="map-source" href="{{ map.source }}" title="{{ map.alt | escape }}">{{ map.credit }} &middot; {{ map.detail }}</a>
        </div>
      {% endfor %}
    </div>
    <div class="map-tools">
      <button type="button" class="survey-toggle" aria-label="Survey lens" aria-pressed="false" hidden>{% include academic-icon.html name="scan-search" %}</button>
      <button type="button" class="cover-map" aria-haspopup="dialog" aria-controls="research-atlas" aria-label="Explore map" title="Explore map" hidden>{% include academic-icon.html name="map" %}<span>Explore map</span></button>
    </div>
    <div class="view-switch" role="group" aria-label="Research regions" hidden>
      {% for entry in site.data.study_maps %}
        {% assign map = entry[1] %}
        <button type="button" data-view="{{ entry[0] }}" aria-pressed="{% if entry[0] == 'terrain' %}true{% else %}false{% endif %}" title="{{ map.place | escape }}">{% include academic-icon.html name=map.icon %}{{ map.topic }}</button>
      {% endfor %}
      <button type="button" class="view-play" aria-label="Play region slideshow" title="Play region slideshow"><span data-play-icon>{% include academic-icon.html name="play" %}</span><span data-pause-icon hidden>{% include academic-icon.html name="pause" %}</span></button>
    </div>
    <span class="view-scale" hidden role="img" aria-label="North up">
      <span class="map-coordinate" data-coordinate aria-hidden="true"></span>
      <span class="north-arrow" aria-hidden="true">N<svg viewBox="0 0 20 24" width="20" height="24" focusable="false"><path d="M10 1 18 22 10 17 2 22Z" fill="#fff" stroke="currentColor"/><path d="M10 1v16l-8 5Z" fill="currentColor"/></svg></span>
      <span class="scale-bar" aria-hidden="true"><span>0</span><span data-distance></span></span>
    </span>
    <span class="sr-only" role="status" data-view-status></span>
  </div></div>
</header>

<div class="measure introduction">
  <section id="biography" class="bio" aria-labelledby="profile-heading">
    <h2 id="profile-heading">About me</h2>
    <img src="{{ author.avatar | relative_url }}" srcset="{{ '/images/qianyi-liu-profile-360.webp' | relative_url }} 360w, {{ author.avatar | relative_url }} 1279w" sizes="(max-width: 960px) 64px, (max-width: 1120px) 100px, 136px" width="1279" height="1288" decoding="async" alt="Portrait of Qianyi Liu">
    <p class="bio-lead">I study how well a landslide model trained in one place works in another, especially where few landslides have been recorded.</p>
    <div class="bio-detail">
      <p>In the <a href="#project-landslide-mapping">northeastern United States</a>, I test models on areas left out of training and examine how slope and drainage influence their predictions.</p>
      <p>In the Pearl River Delta, my colleagues and I simulated 78 tropical cyclones to <a href="#paper-{{ '10.1016/j.gsf.2026.102355' | slugify }}">map flood susceptibility</a>. We also studied how different processes combine to cause <a href="#paper-{{ '10.1016/j.envsoft.2026.107291' | slugify }}">compound flooding</a>.</p>
    </div>
    <div class="bio-actions">
      {% include profile-links.html scholar="true" label="Email and academic profiles" %}
    </div>
  </section>
  <aside id="awards-news" aria-labelledby="news-heading"><h2 id="news-heading">News &amp; awards</h2>
    <ul class="news">{% for item in site.data.news %}{% unless item.date == 'TODO' %}
      <li><span class="news-meta">{{ item.date | escape }}{% if item.type %} &middot; {{ item.type | escape }}{% endif %}</span>{{ item.text | escape }}{% if item.url %}<a href="{{ item.url | escape }}" aria-label="{{ item.link_label | default: 'Read more' | escape }}" title="{{ item.link_label | default: 'Read more' | escape }}">{% include academic-icon.html name="arrow-up-right" %}</a>{% endif %}</li>
    {% endunless %}{% endfor %}</ul>
  </aside>
</div>

<section class="band papers" id="publications"><div class="measure">
  <div class="section-heading"><h2>Publications</h2>
    <div class="publication-tools">
      <a href="{{ author.googlescholar | escape }}">Google Scholar {% include academic-icon.html name="arrow-up-right" %}</a>
      <details class="citation-export">
        <summary>Export citations {% include academic-icon.html name="chevron-down" %}</summary>
        <div>
          <a href="{{ '/assets/citations/qianyi-liu.bib' | relative_url }}" download>{% include academic-icon.html name="download" %} BibTeX <span>(.bib)</span></a>
          <a href="{{ '/assets/citations/qianyi-liu.ris' | relative_url }}" download>{% include academic-icon.html name="download" %} RIS <span>(.ris)</span></a>
        </div>
      </details>
    </div>
  </div>
  <div class="impact" hidden>
    <span id="total_cit" hidden></span><span id="scholar-h" hidden></span>
    <details id="scholar-trend" hidden><summary><span>Citations by year</span> {% include academic-icon.html name="chevron-down" %}</summary><ol></ol></details>
  </div>
  <div class="pub-body">
  {% assign published = site.data.publications | where_exp: "p", "p.status != 'Under Review'" %}
  {% assign selected = published | where: "selected", true %}
  {% assign others = published | where_exp: "p", "p.selected != true" %}
  {% assign review = site.data.publications | where: "status", "Under Review" %}
  {% if selected.size > 0 %}<h3 class="{% if others.size > 0 %}subhead{% else %}sr-only{% endif %}">Selected publications</h3>{% include bibliography.html records=selected %}{% endif %}
  {% if others.size > 0 %}<h3 class="subhead">Other publications</h3>{% include bibliography.html records=others %}{% endif %}
  {% if review.size > 0 %}
  <details class="review-list"><summary>Manuscripts under review ({{ review.size }}) {% include academic-icon.html name="chevron-down" %}</summary>{% include bibliography.html records=review %}</details>
  {% endif %}
  </div>
  <dialog class="figure-viewer" id="publication-figure" aria-labelledby="figure-heading">
    <div class="figure-tools">
      <div><p class="journal" data-figure-venue></p><h3 id="figure-heading">Publication figure</h3></div>
      <button type="button" data-zoom title="Show actual size" aria-label="Show actual size" aria-pressed="false">1:1</button>
      <button type="button" data-close title="Close figure" aria-label="Close figure" autofocus>{% include academic-icon.html name="close" %}</button>
    </div>
    <div class="figure-canvas" tabindex="0" role="region" aria-label="Figure detail"><img alt=""></div>
    <div class="figure-notes"><p data-figure-caption></p><a data-figure-file>Original image</a></div>
  </dialog>
</div></section>

<section class="band" id="research"><div class="measure">
  <div class="section-heading"><h2>Research directions</h2>
    <button type="button" class="atlas-open" aria-haspopup="dialog" aria-controls="research-atlas" hidden>{% include academic-icon.html name="map" %} Explore study areas</button>
  </div>
  {% include atlas.html %}
  <div class="research-grid">{% for theme in site.data.research %}
    {% assign related_project = site.data.projects | where: 'id', theme.project_id | first %}
    <article{% if theme.anchor %} id="{{ theme.anchor | escape }}"{% endif %}>
      {% if theme.scene %}<figure><img src="{{ theme.scene | relative_url }}"{% if theme.scene == terrain.src %} srcset="{% include region-srcset.html src=terrain.src %}" sizes="(max-width: 700px) 100vw, 380px"{% endif %} alt="{{ theme.alt | escape }}" loading="lazy" decoding="async"><figcaption><a href="{{ theme.source | escape }}">{{ theme.credit | escape }}</a></figcaption></figure>{% endif %}
      <h3>{{ theme.title }}</h3><p>{{ theme.description }}</p>
      {% if theme.project_id and related_project %}<a class="theme-project" href="#project-{{ related_project.id | escape }}">View project<span class="sr-only">: {{ related_project.title | escape }}</span> {% include academic-icon.html name="arrow-right" %}</a>{% endif %}
    </article>
  {% endfor %}</div>
</div></section>

<section class="band" id="projects"><div class="measure">
  <div class="section-heading"><h2>Projects</h2></div>
  {% for project in site.data.projects %}
  <article class="project"{% if project.id %} id="project-{{ project.id | escape }}"{% endif %}><p class="meta">{{ project.status }}</p><div><h3>{{ project.title }}</h3><p>{{ project.summary }}</p>
    <details><summary>Methods and outputs {% include academic-icon.html name="chevron-down" %}</summary><p><strong>Methods</strong> &middot; {{ project.methods }}</p><p><strong>Outputs</strong> &middot; {{ project.outputs }}</p></details>
    <div class="project-resources">{% for link in project.links %}
      {% assign start = link.url | slice: 0 %}
      <a class="project-resource" href="{{ link.url | escape }}">{% if link.label == 'DOI' %}Read the paper{% else %}{{ link.label | escape }}{% endif %} {% if start == '#' %}{% include academic-icon.html name="arrow-right" %}{% else %}{% include academic-icon.html name="arrow-up-right" %}{% endif %}</a>
    {% endfor %}</div>
  </div></article>{% endfor %}
</div></section>

<section class="band" id="presentations"><div class="measure">
  <div class="section-heading"><h2>Conference presentations</h2></div>
  {% for talk in site.data.talks %}
    <article class="project presentation"{% if talk.id %} id="{{ talk.id | escape }}"{% endif %}>
      <p class="meta">{% if talk.month_day %}{{ talk.month_day | escape }}, {% endif %}{{ talk.year }} <span>{{ talk.meeting | escape }}</span>{% if talk.number %} <span>{{ talk.number | escape }}</span>{% endif %}</p>
      <div><h3>{{ talk.title | escape }}</h3>
        {% if talk.authors %}<div class="authors">{{ talk.authors | markdownify }}</div>{% endif %}
        {% if talk.abstract_url or talk.url %}
          <div class="project-resources">
            {% if talk.abstract_url %}<a class="project-resource" href="{{ talk.abstract_url | escape }}">Conference abstract<span class="sr-only"> for {{ talk.number | default: talk.title | escape }}</span> {% include academic-icon.html name="arrow-up-right" %}</a>{% endif %}
            {% if talk.url %}<a class="project-resource" href="{{ talk.url | escape }}">{{ talk.label | escape }} {% include academic-icon.html name="arrow-up-right" %}</a>{% endif %}
          </div>
        {% endif %}
      </div>
    </article>
  {% endfor %}
</div></section>

<div class="band"><div class="measure service">
  <section id="teaching"><h2>Teaching</h2>
    <p>As a teaching assistant at Stony Brook University, I help civil engineering students interpret lab results, solve engineering problems and write technical reports.</p>
    <ul class="courses">
      {% for course in site.data.teaching %}
        <li class="course">
          <a href="{{ course.url | escape }}" title="Course syllabus: {{ course.title | escape }}">
            <span>{{ course.course | escape }}</span> <span>{{ course.title | escape }}</span> {% include academic-icon.html name="arrow-up-right" %}
          </a>
          {% if course.semester %}{% unless course.semester contains "TODO" %}<p>{{ course.semester | escape }}</p>{% endunless %}{% endif %}
        </li>
      {% endfor %}
    </ul>
  </section>
  <section id="cv"><h2>Curriculum vitae</h2>
    {% for degree in site.data.education %}<p class="degree"><strong>{{ degree.program | escape }}</strong><br>{{ degree.school | escape }} &middot; {{ degree.year | escape }}</p>{% endfor %}
    <a href="{{ author.cv | relative_url }}" download>Download CV (PDF) {% include academic-icon.html name="download" %}</a>
    <details><summary>Technical skills {% include academic-icon.html name="chevron-down" %}</summary><p>Python, MATLAB, R, SQL &middot; ArcGIS Pro, ArcMap, Google Earth Engine, QGIS &middot; scikit-learn, PyTorch, XGBoost, LightGBM, CatBoost.</p></details>
  </section>
</div></div>

<footer id="contact"><div class="measure foot">
  <div><h2>Contact</h2><a class="email" href="mailto:{{ author.email }}">{{ author.email }}</a>
    <p>Department of Civil Engineering, {{ author.employer }}<br>{{ author.location }}</p></div>
  <div class="foot-tools">{% include profile-links.html scholar="true" label="Contact and academic profiles" %}
    <a class="to-top" href="#about-me">Back to top {% include academic-icon.html name="arrow-up" %}</a>
  </div>
</div></footer>
