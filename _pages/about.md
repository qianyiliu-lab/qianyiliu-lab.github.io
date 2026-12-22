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
<header id="about-me" class="estuary" data-view="terrain">
  <picture>
    <img src="{{ terrain.src | relative_url }}" width="{{ terrain.width }}" height="{{ terrain.height }}" fetchpriority="high" data-grid='{{ terrain | jsonify | escape }}' alt="{{ terrain.alt | escape }}">
  </picture>
  <img class="satellite-image" width="{{ satellite.width }}" height="{{ satellite.height }}" data-src="{{ satellite.src | relative_url }}" data-grid='{{ satellite | jsonify | escape }}' alt="{{ satellite.alt | escape }}" hidden>
  <div class="measure cover-inner">
    <h1>{{ author.name }}</h1>
    <p class="role">{{ author.bio }}</p>
    <p class="institution">{{ author.employer }}</p>
    <p class="fields">I use geospatial AI and remote sensing to map landslide and flood susceptibility.</p>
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
    <button type="button" class="survey-toggle" aria-label="Survey lens" aria-pressed="false" hidden>{% include academic-icon.html name="scan-search" %}</button>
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
    <img src="{{ author.avatar | relative_url }}" width="1279" height="1288" decoding="async" alt="Portrait of Qianyi Liu">
    <p class="bio-lead">I study how machine learning can identify unstable slopes when landslide records are incomplete.</p>
    <p class="bio-detail">In the <a href="#project-landslide-mapping">northeastern United States</a>, I investigate why the factors behind landslides vary from one place to another. In the Pearl River Delta, my colleagues and I used simulations of 78 tropical cyclones to <a href="#paper-{{ '10.1016/j.gsf.2026.102355' | slugify }}">map flood susceptibility</a>. In a related study, we examined how different processes combine to cause <a href="#paper-{{ '10.1016/j.envsoft.2026.107291' | slugify }}">compound flooding</a>.</p>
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
    <a href="{{ author.googlescholar | escape }}">Google Scholar {% include academic-icon.html name="arrow-up-right" %}</a>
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
      {% if theme.scene %}<figure><img src="{{ theme.scene | relative_url }}" alt="{{ theme.alt | escape }}" loading="lazy" decoding="async"><figcaption><a href="{{ theme.source | escape }}">{{ theme.credit | escape }}</a></figcaption></figure>{% endif %}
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
    {% for link in project.links %}<a class="project-resource" href="{{ link.url }}">{% if link.label == 'DOI' %}Read the paper{% else %}{{ link.label }}{% endif %} {% include academic-icon.html name="arrow-up-right" %}</a>{% endfor %}
  </div></article>{% endfor %}
</div></section>

<section class="band" id="presentations"><div class="measure">
  <div class="section-heading"><h2>Conference presentations</h2></div>
  {% for talk in site.data.talks %}
    <article class="project presentation"{% if talk.id %} id="{{ talk.id | escape }}"{% endif %}>
      <p class="meta">{% if talk.month_day %}{{ talk.month_day | escape }}, {% endif %}{{ talk.year }} <span>{{ talk.meeting | escape }}</span>{% if talk.number %} <span>{{ talk.number | escape }}</span>{% endif %}</p>
      <div><h3>{{ talk.title | escape }}</h3>
        {% if talk.url %}<a class="project-resource" href="{{ talk.url | escape }}">{{ talk.label | escape }} {% include academic-icon.html name="arrow-up-right" %}</a>{% endif %}
      </div>
    </article>
  {% endfor %}
</div></section>

<div class="band"><div class="measure service">
  <section id="teaching"><h2>Teaching</h2>
    <p>I help civil engineering students at Stony Brook interpret lab results, solve engineering problems, and communicate their findings in technical reports.</p>
    {% for course in site.data.teaching %}<div class="course"><h3>{{ course.course }}</h3><p>{{ course.role }}, {{ course.institution }}{% if course.semester %}{% unless course.semester contains "TODO" %}, {{ course.semester }}{% endunless %}{% endif %}.</p>
      {% if course.description %}{% unless course.description contains "TODO" %}<p>{{ course.description }}</p>{% endunless %}{% endif %}</div>{% endfor %}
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
