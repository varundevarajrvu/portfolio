/* The terminal from the old site, behind the backtick key. Loaded on first use. */

const github = 'https://github.com/varundevarajrvu';
const email = document.querySelector('.contact__mail .pill__text').textContent;
const projects = [...document.querySelectorAll('.show, .core')].map((el) => el.id);

const dialog = document.createElement('dialog');
dialog.className = 'term';
dialog.setAttribute('aria-label', 'Terminal');
dialog.innerHTML = `
  <div class="term__bar"><p>varun@rvu: ~/portfolio</p><button type="button">esc to close</button></div>
  <div class="term__body" data-lenis-prevent>
    <div role="log"></div>
    <form class="term__ask"><label for="term-input"><span aria-hidden="true">varun@rvu:~$</span><span class="sr-only">Terminal command</span></label>
    <input id="term-input" autocomplete="off" autocapitalize="off" spellcheck="false"></form>
  </div>`;
document.body.append(dialog);
const body = dialog.querySelector('.term__body');
const log = dialog.querySelector('[role=log]');
const form = dialog.querySelector('form');
const input = dialog.querySelector('input');

const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const dim = (text) => make('span', text);
const print = (...parts) => {
  const line = document.createElement('p');
  line.append(...parts);
  log.append(line);
};
const link = (text, href) => {
  const a = Object.assign(make('a', text), { href });
  if (href.startsWith('http')) Object.assign(a, { target: '_blank', rel: 'noopener' });
  // The page handles its own links once the dialog is out of the way.
  if (href.startsWith('#')) a.addEventListener('click', () => dialog.close());
  return a;
};

const commands = {
  help() {
    [['whoami', 'who I am'], ['ls', 'list projects'], ['open <project>', 'jump to a project'], ['contact', 'how to reach me'],
      ['github', 'open my GitHub'], ['clear', 'clear the screen'], ['exit', 'close the terminal'], ['off', 'turn the ` key off for this visit']]
      .forEach(([name, what]) => print(make('b', name), dim(what)));
  },
  whoami() {
    print('Varun Devaraj, AI and ML student at RV University.');
    print('I build AI that runs on your machine: voice, vision and language models. No cloud.');
  },
  ls() { print(...projects.map((id) => link(`${id}/`, `#${id}`))); },
  open(arg) {
    const id = arg.replace(/\/$/, '').toLowerCase();
    if (!projects.includes(id)) return print(dim(id ? `open: no such project: ${id} (try ls)` : 'usage: open <project> (try ls)'));
    print(dim(`opening ${id}`));
    const a = link('', `#${id}`);
    log.append(a);
    a.click();
    a.remove();
  },
  contact() {
    print(make('b', 'email'), link(email, `mailto:${email}`));
    print(make('b', 'github'), link('github.com/varundevarajrvu', github));
    print(make('b', 'linkedin'), link('linkedin.com/in/varundevarajrvu', 'https://www.linkedin.com/in/varundevarajrvu'));
    const resume = link('Varun-Devaraj-Resume.pdf', 'assets/Varun-Devaraj-Resume.pdf');
    resume.target = '_blank';
    print(make('b', 'resume'), resume);
  },
  github() {
    print(dim('opening github.com/varundevarajrvu'));
    window.open(github, '_blank', 'noopener');
  },
  clear() { log.replaceChildren(); },
  sudo() { print(dim('nice try. this machine only takes orders from varun.')); },
  exit() { dialog.close(); },
  off() {
    sessionStorage.setItem('terminal', 'off');
    print(dim('the ` key is off until you close this tab.'));
  },
};
const aliases = { projects: 'ls', dir: 'ls', cd: 'open', email: 'contact', about: 'whoami', cls: 'clear', quit: 'exit' };

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const typed = input.value.trim();
  input.value = '';
  print(dim('varun@rvu:~$ '), typed);
  const [name, ...rest] = typed.split(/\s+/);
  const key = name.toLowerCase();
  const command = Object.hasOwn(aliases, key) ? aliases[key] : key;
  if (Object.hasOwn(commands, command)) commands[command](rest.join(' '));
  else if (name) print(dim(`command not found: ${name}. try help`));
  body.scrollTop = body.scrollHeight;
});
dialog.addEventListener('keydown', (e) => {
  if (e.key !== '`') return;
  e.preventDefault();
  dialog.close();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog || e.target.closest('button')) dialog.close(); // the backdrop, or the button
  else if (!e.target.closest('a') && !String(getSelection())) input.focus();
});

export function open() {
  if (!log.children.length) {
    commands.whoami();
    print(dim('type help to see what works here.'));
  }
  dialog.showModal();
  input.focus();
}
