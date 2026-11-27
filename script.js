// --- SISTEMA DE LOGIN, REGISTRO E SAVE (localStorage) ---
let usuarioAtual = null;

function registrar() {
    const user = document.getElementById("usuario").value.trim();
    const pass = document.getElementById("senha").value.trim();
    const msg = document.getElementById("msg-auth");

    if (!user || !pass) {
        msg.innerText = "Preencha usuário e senha!";
        return;
    }

    if (localStorage.getItem("conta_" + user)) {
        msg.innerText = "Este usuário já existe!";
        return;
    }

    // Cria a conta com posição inicial salva (x: 50, y: 120)
    const dadosConta = {
        senha: pass,
        x: 50,
        y: 120
    };

    localStorage.setItem("conta_" + user, JSON.stringify(dadosConta));
    msg.style.color = "#04AA6D";
    msg.innerText = "Conta criada! Clique em Entrar.";
}

function fazerLogin() {
    const user = document.getElementById("usuario").value.trim();
    const pass = document.getElementById("senha").value.trim();
    const msg = document.getElementById("msg-auth");

    const dadosSalvos = localStorage.getItem("conta_" + user);

    if (!dadosSalvos) {
        msg.style.color = "#ff6b6b";
        msg.innerText = "Usuário não encontrado!";
        return;
    }

    const conta = JSON.parse(dadosSalvos);

    if (conta.senha !== pass) {
        msg.style.color = "#ff6b6b";
        msg.innerText = "Senha incorreta!";
        return;
    }

    // Login bem-sucedido: carrega a posição salva do jogador
    usuarioAtual = user;
    eu.x = conta.x;
    eu.y = conta.y;

    document.getElementById("nome-exibido").innerText = usuarioAtual;
    document.getElementById("tela-auth").style.display = "none";
    document.getElementById("tela-jogo").style.display = "block";

    iniciarMultiplayer();
}

function salvarProgresso() {
    if (!usuarioAtual) return;
    const dadosSalvos = JSON.parse(localStorage.getItem("conta_" + usuarioAtual));
    dadosSalvos.x = eu.x;
    dadosSalvos.y = eu.y;
    localStorage.setItem("conta_" + usuarioAtual, JSON.stringify(dadosSalvos));
}

function sair() {
    salvarProgresso();
    location.reload(); // Recarrega a página para voltar ao login
}

// --- LÓGICA DO JOGO E MULTIPLAYER ---
const canvas = document.getElementById("jogoCanvas");
const ctx = canvas.getContext("2d");

let eu = { x: 50, y: 120, cor: "red" };
let amigo = { x: 400, y: 120, cor: "blue", conectado: false };
let teclas = {};
let conexao = null;
let peer = null;

function iniciarMultiplayer() {
    peer = new Peer();

    peer.on('open', function(id) {
        document.getElementById('meu-id').innerText = id;
    });

    peer.on('connection', function(conn) {
        conexao = conn;
        configurarConexao();
    });

    // Inicia o loop do jogo somente após logar
    setInterval(atualizarJogo, 20);
}

function conectarAmigo() {
    const idAmigo = document.getElementById('id-amigo').value;
    if (!idAmigo) return alert("Digite o ID do seu amigo!");

    eu.cor = "blue";
    amigo.cor = "red";

    conexao = peer.connect(idAmigo);
    configurarConexao();
}

function configurarConexao() {
    conexao.on('open', function() {
        amigo.conectado = true;
        document.getElementById('status').innerText = "Conectado! Mova com as SETAS.";
        document.getElementById('status').style.color = "#04AA6D";
        // Envia sua posição atual assim que conecta
        conexao.send({ x: eu.x, y: eu.y });
    });

    conexao.on('data', function(dados) {
        amigo.x = dados.x;
        amigo.y = dados.y;
        amigo.conectado = true;
    });
}

window.addEventListener('keydown', e => teclas[e.key] = true);
window.addEventListener('keyup', e => teclas[e.key] = false);

function atualizarJogo() {
    let moveu = false;
    const velocidade = 3;

    if (teclas["ArrowLeft"] && eu.x > 0) { eu.x -= velocidade; moveu = true; }
    if (teclas["ArrowRight"] && eu.x < canvas.width - 30) { eu.x += velocidade; moveu = true; }
    if (teclas["ArrowUp"] && eu.y > 0) { eu.y -= velocidade; moveu = true; }
    if (teclas["ArrowDown"] && eu.y < canvas.height - 30) { eu.y += velocidade; moveu = true; }

    if (moveu) {
        salvarProgresso(); // Salva a nova coordenada no navegador
        if (conexao && conexao.open) {
            conexao.send({ x: eu.x, y: eu.y });
        }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenha o seu quadrado e o seu nome em cima dele
    ctx.fillStyle = eu.cor;
    ctx.fillRect(eu.x, eu.y, 30, 30);
    ctx.fillStyle = "black";
    ctx.font = "11px Arial";
    ctx.fillText(usuarioAtual, eu.x, eu.y - 5);

    // Desenha o quadrado do amigo
    if (amigo.conectado) {
        ctx.fillStyle = amigo.cor;
        ctx.fillRect(amigo.x, amigo.y, 30, 30);
    }
}
