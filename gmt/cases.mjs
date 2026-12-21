// The project's own benchmark templates (output, tag, demo and layout) plus a larger product list.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { Liquid } = require('../dist/liquid.node.js');
const todolist = require('./inputs/todolist.json');

const root = fileURLToPath(new URL('./inputs', import.meta.url));
const engine = new Liquid({ root, extname: '.liquid' });
const cached = new Liquid({ root, extname: '.liquid', cache: true });
const render = (template) => (i) => engine.parseAndRender(`${template}${i % 1000}`, { n: i % 1000, name: `user ${i % 97}` });

const products = Array.from({ length: 50 }, (_, i) => ({
  id: i, title: `Product <${i}>`, price: 3.5 * i, tags: ['a', 'b', `t${i % 5}`], available: i % 3 !== 0,
}));
const shop = engine.parse(`{% assign sorted = products | where: "available" | sort: "title" %}
{% for p in sorted limit: 40 %}<li class="{% cycle 'odd', 'even' %}">{{ forloop.index }}. {{ p.title | escape }}
{% if p.price > limit %}{{ p.price | times: 1.19 | round: 2 }}{% else %}{{ p.price }}{% endif %}
{{ p.tags | join: ", " | upcase }}{% unless forloop.last %},{% endunless %}</li>{% endfor %}
{% capture total %}{{ products | map: "price" | sum }}{% endcapture %}{{ total | append: " EUR" }}`);

export const cases = {
  'output literal': render('{{false}}{{"foo"}}{{32.322}}{{ name }}'),
  'output truncate': render('{{ name | truncate: 3}}'),
  'output date': render('{{"2024-03-10T09:30:15Z" | date: "%d%Y%m"}}'),
  'output escape': render('{{"1<2" | append: name | escape}}'),
  'output default': render('{{"" | default: n}}'),
  'tag if and unless': render('{% if n > 500 %}foo{% endif %}{%unless "foo"%}true{%else%}false{%endunless%}'),
  'tag for': render('{% for i in (1..30) %}{{forloop.index}}{% endfor %}'),
  'tag case': render('{%case 3%}{% when 1 %}1{% when 2 %}2{% when 3 %}3{%endcase%}'),
  'tag assign and capture': render('{%assign a="foo bar"%}{%capture foo%}what is {{a}}{%endcapture%}{{foo}}'),
  'tag increment and decrement': render('{%increment a%}{%decrement b%}'),
  'tag tablerow': render('{%tablerow i in (1..10) cols:3%}{{i}}{%endtablerow%}'),
  'demo page from file': (i) => engine.renderFile('todolist', { ...todolist, n: i }),
  'demo page from cache': (i) => cached.renderFile('todolist', { ...todolist, n: i }),
  layout: render('{% layout "layout" %}{% block body %}a small body {{ n }}{% endblock %}'),
  'long static html': (i) => engine.renderFile('lorem-html', { n: i }),
  'product list': (i) => engine.render(shop, { products, limit: i % 150 }),
  'product list sync': (i) => engine.renderSync(shop, { products, limit: i % 150 }),
};
