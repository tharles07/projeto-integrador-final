// ============================================
// CONFIGURAÇÕES GLOBAIS
// ============================================
const API_URL = '/api/clientes';

// ============================================
// FUNÇÕES UTILITÁRIAS
// ============================================

// Mostrar mensagem temporária
function mostrarMensagem(elementoId, texto, tipo, tempo = 3000) {
    const elemento = document.getElementById(elementoId);
    if (!elemento) return;
    
    elemento.textContent = texto;
    elemento.className = 'mensagem ' + tipo;
    
    setTimeout(() => {
        elemento.style.display = 'none';
        elemento.className = 'mensagem';
    }, tempo);
}

// Formatar telefone (enquanto digita)
function formatarTelefone(input) {
    let valor = input.value.replace(/\D/g, '');
    
    if (valor.length <= 10) {
        valor = valor.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    } else {
        valor = valor.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
    }
    
    input.value = valor;
}

// Validar telefone
function validarTelefone(telefone) {
    const numeros = telefone.replace(/\D/g, '');
    return numeros.length >= 10 && numeros.length <= 11;
}

// ============================================
// FUNÇÕES DA PÁGINA INICIAL (index.html)
// ============================================

async function carregarStatusInicial() {
    const totalEl = document.getElementById('total');
    const statusEl = document.getElementById('api-status');
    
    if (!totalEl) return;
    
    try {
        const response = await fetch(`${API_URL}/total`);
        
        if (!response.ok) throw new Error('Erro na resposta');
        
        const data = await response.json();
        totalEl.innerHTML = `✅ Total de clientes: <strong>${data.total}</strong>`;
        totalEl.className = 'status-ok';
        
        if (statusEl) {
            statusEl.innerHTML = '🟢 API conectada';
            statusEl.style.color = '#28a745';
        }
        
    } catch (error) {
        console.error('Erro:', error);
        totalEl.innerHTML = '❌ Erro ao conectar';
        totalEl.className = 'status-erro';
        
        if (statusEl) {
            statusEl.innerHTML = '🔴 API indisponível';
            statusEl.style.color = '#dc3545';
        }
    }
}

// ============================================
// FUNÇÕES DE CADASTRO (clientes.html)
// ============================================

async function salvarCliente() {
    const nome = document.getElementById('nome')?.value.trim();
    const telefone = document.getElementById('telefone')?.value.trim();
    const endereco = document.getElementById('endereco')?.value.trim();
    
    // Validações
    if (!nome) {
        mostrarMensagem('mensagem', '❌ Nome é obrigatório!', 'erro');
        document.getElementById('nome')?.focus();
        return;
    }
    
    if (!telefone) {
        mostrarMensagem('mensagem', '❌ Telefone é obrigatório!', 'erro');
        document.getElementById('telefone')?.focus();
        return;
    }
    
    if (!validarTelefone(telefone)) {
        mostrarMensagem('mensagem', '❌ Telefone inválido! Use (XX) XXXXX-XXXX', 'erro');
        return;
    }
    
    const cliente = {
        nome: nome,
        telefone: telefone.replace(/\D/g, ''),
        endereco: endereco || null
    };
    
    try {
        mostrarMensagem('mensagem', '⏳ Salvando...', 'info');
        
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cliente)
        });
        
        if (!response.ok) {
            let erroMsg = 'Erro ao salvar';
            try {
                const erro = await response.json();
                erroMsg = erro.message || erroMsg;
            } catch {
                erroMsg = await response.text() || erroMsg;
            }
            throw new Error(erroMsg);
        }
        
        const data = await response.json();
        
        mostrarMensagem('mensagem', `✅ Cliente "${data.nome}" cadastrado!`, 'sucesso');
        
        // Limpar formulário
        document.getElementById('nome').value = '';
        document.getElementById('telefone').value = '';
        document.getElementById('endereco').value = '';
        
        // Redirecionar
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('mensagem', '❌ Erro: ' + error.message, 'erro');
    }
}

// ============================================
// FUNÇÕES DO DASHBOARD (dashboard.html)
// ============================================

async function carregarClientes() {
    const loading = document.getElementById('loading');
    const tabela = document.getElementById('tabela');
    const semDados = document.getElementById('sem-dados');
    const tbody = document.getElementById('tabela-corpo');
    
    if (!tbody) return;
    
    mostrarCarregando(true);
    
    try {
        const response = await fetch(API_URL);
        
        if (!response.ok) throw new Error('Erro ao carregar');
        
        const clientes = await response.json();
        
        loading.style.display = 'none';
        
        if (!clientes || clientes.length === 0) {
            tabela.style.display = 'none';
            semDados.style.display = 'block';
            return;
        }
        
        tabela.style.display = 'table';
        semDados.style.display = 'none';
        
        tbody.innerHTML = clientes.map(cliente => `
            <tr>
                <td>${cliente.id}</td>
                <td>${cliente.nome}</td>
                <td>${formatarTelefoneExibicao(cliente.telefone)}</td>
                <td>${cliente.endereco || '-'}</td>
                <td class="acoes">
                    <button class="btn pequeno vermelho" onclick="excluirCliente(${cliente.id})">🗑️ Excluir</button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Erro:', error);
        loading.style.display = 'none';
        semDados.style.display = 'block';
        semDados.innerHTML = '❌ Erro ao carregar clientes';
    }
}

async function buscarClientes() {
    const nome = document.getElementById('busca')?.value.trim();
    
    if (!nome) {
        carregarClientes();
        return;
    }
    
    const loading = document.getElementById('loading');
    const tabela = document.getElementById('tabela');
    const semDados = document.getElementById('sem-dados');
    const tbody = document.getElementById('tabela-corpo');
    
    loading.style.display = 'block';
    tabela.style.display = 'none';
    semDados.style.display = 'none';
    
    try {
        const response = await fetch(`${API_URL}/buscar?nome=${encodeURIComponent(nome)}`);
        const clientes = await response.json();
        
        loading.style.display = 'none';
        
        if (!clientes || clientes.length === 0) {
            semDados.style.display = 'block';
            semDados.innerHTML = 'Nenhum cliente encontrado';
            return;
        }
        
        tabela.style.display = 'table';
        tbody.innerHTML = clientes.map(cliente => `
            <tr>
                <td>${cliente.id}</td>
                <td>${cliente.nome}</td>
                <td>${formatarTelefoneExibicao(cliente.telefone)}</td>
                <td>${cliente.endereco || '-'}</td>
                <td class="acoes">
                    <button class="btn pequeno vermelho" onclick="excluirCliente(${cliente.id})">🗑️ Excluir</button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Erro:', error);
        loading.style.display = 'none';
        semDados.style.display = 'block';
        semDados.innerHTML = '❌ Erro na busca';
    }
}

async function excluirCliente(id) {
    if (!confirm('Tem certeza que deseja excluir este cliente?')) return;
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Erro ao excluir');
        
        alert('✅ Cliente excluído com sucesso!');
        carregarClientes();
        
    } catch (error) {
        console.error('Erro:', error);
        alert('❌ Erro ao excluir cliente');
    }
}

function formatarTelefoneExibicao(telefone) {
    if (!telefone) return '-';
    const numeros = telefone.replace(/\D/g, '');
    
    if (numeros.length === 10) {
        return numeros.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    } else if (numeros.length === 11) {
        return numeros.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    return telefone;
}

function mostrarCarregando(mostrar) {
    const loading = document.getElementById('loading');
    const tabela = document.getElementById('tabela');
    const semDados = document.getElementById('sem-dados');
    
    if (loading) loading.style.display = mostrar ? 'block' : 'none';
    if (tabela) tabela.style.display = mostrar ? 'none' : 'table';
    if (semDados) semDados.style.display = 'none';
}

// ============================================
// FUNÇÕES DE NAVEGAÇÃO
// ============================================

function voltar() {
    window.location.href = 'dashboard.html';
}

function novoCliente() {
    window.location.href = 'cadastro-cliente.html';
}