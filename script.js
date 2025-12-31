// 彩票统计Web应用 - 主脚本
class LotteryStatsApp {
    constructor() {
        this.apiUrl = 'https://28.run/api/lottery/recent/';
        this.data = {
            records: [],
            stats13: {},
            stats14: {},
            lastUpdate: null
        };
        this.charts = {};
        this.currentPage = 1;
        this.itemsPerPage = 20;
        this.filterType = 'all';
        this.settings = {};
        this.init();
    }

    // 初始化应用
    async init() {
        console.log('彩票统计应用初始化...');
        
        // 加载设置
        this.loadSettings();
        
        // 设置主题
        this.applyTheme();
        
        // 初始化事件监听
        this.initEventListeners();
        
        // 加载数据
        await this.loadData();
        
        // 初始化图表
        this.initCharts();
        
        // 更新界面
        this.updateUI();
        
        // 设置自动更新
        this.setupAutoUpdate();
        
        console.log('应用初始化完成');
    }

    // 加载设置
    loadSettings() {
        this.settings = {
            darkMode: localStorage.getItem('darkMode') === 'true',
            autoUpdate: parseInt(localStorage.getItem('autoUpdate')) || 300,
            fetchCount: parseInt(localStorage.getItem('fetchCount')) || 100,
            alertThreshold: parseInt(localStorage.getItem('alertThreshold')) || 30,
            alertEnabled: localStorage.getItem('alertEnabled') !== 'false'
        };
        
        // 更新界面元素
        document.getElementById('darkMode').checked = this.settings.darkMode;
        document.getElementById('autoUpdate').value = this.settings.autoUpdate;
        document.getElementById('fetchCount').value = this.settings.fetchCount;
        document.getElementById('alertThreshold').value = this.settings.alertThreshold;
        document.getElementById('alertEnabled').checked = this.settings.alertEnabled;
    }

    // 保存设置
    saveSettings() {
        this.settings = {
            darkMode: document.getElementById('darkMode').checked,
            autoUpdate: parseInt(document.getElementById('autoUpdate').value),
            fetchCount: parseInt(document.getElementById('fetchCount').value),
            alertThreshold: parseInt(document.getElementById('alertThreshold').value),
            alertEnabled: document.getElementById('alertEnabled').checked
        };
        
        Object.keys(this.settings).forEach(key => {
            localStorage.setItem(key, this.settings[key]);
        });
        
        this.showToast('设置已保存', 'success');
        this.setupAutoUpdate();
    }

    // 应用主题
    applyTheme() {
        if (this.settings.darkMode) {
            document.body.setAttribute('data-theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
        }
    }

    // 切换主题
    toggleDarkMode() {
        this.settings.darkMode = !this.settings.darkMode;
        this.applyTheme();
        localStorage.setItem('darkMode', this.settings.darkMode);
    }

    // 初始化事件监听
    initEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', () => {
            Object.values(this.charts).forEach(chart => {
                if (chart) chart.resize();
            });
        });

        // 离线/在线检测
        window.addEventListener('online', () => this.updateConnectionStatus(true));
        window.addEventListener('offline', () => this.updateConnectionStatus(false));
    }

    // 更新连接状态
    updateConnectionStatus(online) {
        const statusIcon = document.getElementById('statusIcon');
        const statusText = document.getElementById('statusText');
        
        if (online) {
            statusIcon.className = 'fas fa-circle online';
            statusText.textContent = '在线';
            statusIcon.style.color = '#4caf50';
        } else {
            statusIcon.className = 'fas fa-circle offline';
            statusText.textContent = '离线';
            statusIcon.style.color = '#f44336';
        }
    }

    // 显示加载动画
    showLoading(show) {
        const loading = document.getElementById('loading');
        if (show) {
            loading.style.display = 'block';
        } else {
            loading.style.display = 'none';
        }
    }

    // 显示消息提示
    showToast(message, type = 'info', duration = 3000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    }

    // 切换菜单
    toggleMenu() {
        const sidebar = document.querySelector('.sidebar');
        sidebar.classList.toggle('active');
    }

    // 显示指定部分
    showSection(sectionId) {
        // 隐藏所有部分
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        
        // 显示目标部分
        document.getElementById(sectionId).classList.add('active');
        
        // 更新菜单项激活状态
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // 更新底部导航激活状态
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // 设置活动菜单项
        const activeMenuItem = document.querySelector(`.menu-item[onclick*="${sectionId}"]`);
        const activeNavItem = document.querySelector(`.nav-item[onclick*="${sectionId}"]`);
        
        if (activeMenuItem) activeMenuItem.classList.add('active');
        if (activeNavItem) activeNavItem.classList.add('active');
        
        // 关闭侧边栏
        this.toggleMenu();
        
        // 更新图表大小
        setTimeout(() => {
            Object.values(this.charts).forEach(chart => {
                if (chart) chart.resize();
            });
        }, 300);
    }

    // 加载数据
    async loadData() {
        this.showLoading(true);
        
        try {
            const response = await fetch(`${this.apiUrl}${this.settings.fetchCount}`, {
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.code === 0 && data.data) {
                this.data.records = data.data;
                this.data.lastUpdate = new Date();
                this.processData();
                this.saveLocalData();
                this.updateConnectionStatus(true);
                this.showToast('数据更新成功', 'success');
            } else {
                throw new Error('API返回数据格式错误');
            }
            
        } catch (error) {
            console.error('获取数据失败:', error);
            this.showToast('获取数据失败，使用本地数据', 'error');
            this.loadLocalData();
        } finally {
            this.showLoading(false);
        }
    }

    // 处理数据
    processData() {
        if (!this.data.records || this.data.records.length === 0) {
            return;
        }

        // 计算每个号码的总和
        this.data.records.forEach(record => {
            const numbers = record.opencode.split(',').map(num => parseInt(num.trim()));
            record.total = numbers.reduce((a, b) => a + b, 0);
        });

        // 计算13点统计
        this.data.stats13 = this.calculatePointStats(13);
        
        // 计算14点统计
        this.data.stats14 = this.calculatePointStats(14);
    }

    // 计算点数统计
    calculatePointStats(point) {
        const pointRecords = this.data.records.filter(r => r.total === point);
        const pointExpects = pointRecords.map(r => parseInt(r.expect)).sort((a, b) => a - b);
        
        if (pointExpects.length === 0) {
            return {
                count: 0,
                frequency: 0,
                currentMissing: this.data.records.length,
                maxMissing: 0,
                avgMissing: 0,
                missingRecords: [],
                longMissing: []
            };
        }

        // 计算遗漏
        const missingRecords = [];
        for (let i = 1; i < pointExpects.length; i++) {
            const missing = pointExpects[i] - pointExpects[i-1] - 1;
            if (missing > 0) {
                missingRecords.push({
                    start: pointExpects[i-1] + 1,
                    end: pointExpects[i] - 1,
                    length: missing
                });
            }
        }

        // 当前遗漏
        const lastExpect = pointExpects[pointExpects.length - 1];
        const currentExpect = parseInt(this.data.records[0].expect);
        const currentMissing = currentExpect - lastExpect;

        // 统计
        const maxMissing = missingRecords.length > 0 ? 
            Math.max(...missingRecords.map(m => m.length)) : 0;
        const avgMissing = missingRecords.length > 0 ? 
            missingRecords.reduce((sum, m) => sum + m.length, 0) / missingRecords.length : 0;
        const frequency = (pointRecords.length / this.data.records.length * 100).toFixed(2);

        // 超过30期的遗漏
        const longMissing = missingRecords.filter(m => m.length >= 30);

        return {
            count: pointRecords.length,
            frequency: parseFloat(frequency),
            currentMissing,
            maxMissing,
            avgMissing: parseFloat(avgMissing.toFixed(1)),
            missingRecords,
            longMissing
        };
    }

    // 保存本地数据
    saveLocalData() {
        try {
            const saveData = {
                records: this.data.records,
                lastUpdate: this.data.lastUpdate
            };
            localStorage.setItem('lotteryData', JSON.stringify(saveData));
            console.log('数据已保存到本地存储');
        } catch (error) {
            console.error('保存数据失败:', error);
        }
    }

    // 加载本地数据
    loadLocalData() {
        try {
            const savedData = localStorage.getItem('lotteryData');
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                this.data.records = parsedData.records;
                this.data.lastUpdate = new Date(parsedData.lastUpdate);
                this.processData();
                this.updateConnectionStatus(false);
            } else {
                this.showToast('无本地数据，请连接网络', 'warning');
            }
        } catch (error) {
            console.error('加载本地数据失败:', error);
        }
    }

    // 更新界面
    updateUI() {
        // 更新控制面板
        this.updateDashboard();
        
        // 更新13点分析
        this.updatePoint13Analysis();
        
        // 更新14点分析
        this.updatePoint14Analysis();
        
        // 更新对比分析
        this.updateCompareAnalysis();
        
        // 更新开奖历史
        this.updateHistory();
        
        // 更新警报
        this.updateAlerts();
        
        // 更新图表
        this.updateCharts();
    }

    // 更新控制面板
    updateDashboard() {
        if (!this.data.records || this.data.records.length === 0) return;

        const total = this.data.records.length;
        const stats13 = this.data.stats13;
        const stats14 = this.data.stats14;

        // 基本统计
        document.getElementById('totalPeriods').textContent = total;
        document.getElementById('point13Count').textContent = stats13.count;
        document.getElementById('point14Count').textContent = stats14.count;

        // 遗漏信息
        document.getElementById('missing13Current').textContent = stats13.currentMissing;
        document.getElementById('missing14Current').textContent = stats14.currentMissing;
        document.getElementById('missing13Max').textContent = stats13.maxMissing;
        document.getElementById('missing14Max').textContent = stats14.maxMissing;

        // 更新最新开奖
        this.updateRecentTable();
    }

    // 更新最新开奖表格
    updateRecentTable() {
        const tbody = document.getElementById('recentTable');
        tbody.innerHTML = '';

        if (this.data.records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="no-data">暂无数据</td></tr>';
            return;
        }

        const recentRecords = this.data.records.slice(0, 10);
        
        recentRecords.forEach(record => {
            const tr = document.createElement('tr');
            const pointClass = record.total === 13 ? 'point-13' : 
                              record.total === 14 ? 'point-14' : '';
            
            tr.innerHTML = `
                <td>${record.expect}</td>
                <td>${record.opencode}</td>
                <td class="${pointClass}">${record.total}</td>
                <td>${record.opentime.split(' ')[1]}</td>
            `;
            
            tbody.appendChild(tr);
        });
    }

    // 更新13点分析
    updatePoint13Analysis() {
        const stats = this.data.stats13;
        
        document.getElementById('p13Count').textContent = stats.count;
        document.getElementById('p13Freq').textContent = `${stats.frequency}%`;
        document.getElementById('p13Current').textContent = stats.currentMissing;
        document.getElementById('p13Max').textContent = stats.maxMissing;
        document.getElementById('p13Avg').textContent = stats.avgMissing;
        document.getElementById('p13Long').textContent = stats.longMissing ? stats.longMissing.length : 0;

        // 更新遗漏记录
        this.updateMissingRecords('missing13Records', stats.longMissing || []);
    }

    // 更新14点分析
    updatePoint14Analysis() {
        const stats = this.data.stats14;
        
        document.getElementById('p14Count').textContent = stats.count;
        document.getElementById('p14Freq').textContent = `${stats.frequency}%`;
        document.getElementById('p14Current').textContent = stats.currentMissing;
        document.getElementById('p14Max').textContent = stats.maxMissing;
        document.getElementById('p14Avg').textContent = stats.avgMissing;
        document.getElementById('p14Long').textContent = stats.longMissing ? stats.longMissing.length : 0;

        // 更新遗漏记录
        this.updateMissingRecords('missing14Records', stats.longMissing || []);
    }

    // 更新遗漏记录显示
    updateMissingRecords(elementId, records) {
        const container = document.getElementById(elementId);
        container.innerHTML = '';

        if (records.length === 0) {
            container.innerHTML = '<div class="no-data">暂无超过30期的遗漏记录</div>';
            return;
        }

        records.forEach(record => {
            const div = document.createElement('div');
            div.className = `record-item ${record.length >= 50 ? 'long' : ''}`;
            div.innerHTML = `
                <div class="record-periods">第${record.start}期 - 第${record.end}期</div>
                <div class="record-length">${record.length} 期</div>
                <div class="record-info">共遗漏 ${record.length} 期</div>
            `;
            container.appendChild(div);
        });
    }

    // 更新对比分析
    updateCompareAnalysis() {
        const stats13 = this.data.stats13;
        const stats14 = this.data.stats14;

        document.getElementById('c13Count').textContent = stats13.count;
        document.getElementById('c13Freq').textContent = `${stats13.frequency}%`;
        document.getElementById('c13Current').textContent = stats13.currentMissing;
        document.getElementById('c13Max').textContent = stats13.maxMissing;

        document.getElementById('c14Count').textContent = stats14.count;
        document.getElementById('c14Freq').textContent = `${stats14.frequency}%`;
        document.getElementById('c14Current').textContent = stats14.currentMissing;
        document.getElementById('c14Max').textContent = stats14.maxMissing;
    }

    // 更新开奖历史
    updateHistory() {
        const tbody = document.getElementById('historyTable');
        tbody.innerHTML = '';

        if (this.data.records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="no-data">暂无数据</td></tr>';
            return;
        }

        const filter = document.getElementById('filterType').value;
        const pageSize = parseInt(document.getElementById('pageSize').value);
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = Math.min(start + this.itemsPerPage, pageSize);

        let filteredRecords = [...this.data.records];
        
        if (filter === '13') {
            filteredRecords = filteredRecords.filter(r => r.total === 13);
        } else if (filter === '14') {
            filteredRecords = filteredRecords.filter(r => r.total === 14);
        } else if (filter === 'other') {
            filteredRecords = filteredRecords.filter(r => r.total !== 13 && r.total !== 14);
        }

        const displayRecords = filteredRecords.slice(start, end);

        if (displayRecords.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="no-data">暂无数据</td></tr>';
            return;
        }

        displayRecords.forEach(record => {
            const tr = document.createElement('tr');
            const pointClass = record.total === 13 ? 'point-13' : 
                              record.total === 14 ? 'point-14' : '';
            
            tr.innerHTML = `
                <td>${record.expect}</td>
                <td>${record.opencode}</td>
                <td class="${pointClass}">${record.total}</td>
                <td>${record.opentime}</td>
            `;
            
            tbody.appendChild(tr);
        });

        // 更新分页信息
        this.updatePagination(filteredRecords.length, pageSize);
    }

    // 更新分页
    updatePagination(totalItems, pageSize) {
        const totalPages = Math.ceil(Math.min(totalItems, pageSize) / this.itemsPerPage);
        document.getElementById('pageInfo').textContent = `第${this.currentPage}页 / 共${totalPages}页`;
        
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        
        prevBtn.disabled = this.currentPage <= 1;
        nextBtn.disabled = this.currentPage >= totalPages;
    }

    // 上一页
    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.updateHistory();
        }
    }

    // 下一页
    nextPage() {
        this.currentPage++;
        this.updateHistory();
    }

    // 过滤历史记录
    filterHistory() {
        this.currentPage = 1;
        this.filterType = document.getElementById('filterType').value;
        this.updateHistory();
    }

    // 重新加载历史记录
    loadHistory() {
        this.currentPage = 1;
        this.updateHistory();
    }

    // 更新警报
    updateAlerts() {
        const stats13 = this.data.stats13;
        const stats14 = this.data.stats14;
        const threshold = this.settings.alertThreshold || 30;
        
        // 更新13点警报
        const alert13 = document.getElementById('alertCard13');
        if (stats13.currentMissing >= threshold && this.settings.alertEnabled) {
            alert13.classList.remove('warning');
            alert13.classList.add('danger');
            alert13.querySelector('h3').innerHTML = '<i class="fas fa-exclamation-circle"></i> 13点遗漏警报';
        } else {
            alert13.classList.remove('danger');
            alert13.classList.add('warning');
            alert13.querySelector('h3').innerHTML = '<i class="fas fa-exclamation-triangle"></i> 13点遗漏警报';
        }
        
        // 更新14点警报
        const alert14 = document.getElementById('alertCard14');
        if (stats14.currentMissing >= threshold && this.settings.alertEnabled) {
            alert14.classList.remove('warning');
            alert14.classList.add('danger');
            alert14.querySelector('h3').innerHTML = '<i class="fas fa-exclamation-circle"></i> 14点遗漏警报';
        } else {
            alert14.classList.remove('danger');
            alert14.classList.add('warning');
            alert14.querySelector('h3').innerHTML = '<i class="fas fa-exclamation-triangle"></i> 14点遗漏警报';
        }
    }

    // 初始化图表
    initCharts() {
        // 13点遗漏走势图
        const ctx13 = document.getElementById('chart13');
        if (ctx13) {
            this.charts.chart13 = new Chart(ctx13, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: '遗漏期数',
                        data: [],
                        borderColor: '#2196f3',
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(0,0,0,0.1)'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            }
                        }
                    }
                }
            });
        }
        
        // 14点遗漏走势图
        const ctx14 = document.getElementById('chart14');
        if (ctx14) {
            this.charts.chart14 = new Chart(ctx14, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: '遗漏期数',
                        data: [],
                        borderColor: '#ff9800',
                        backgroundColor: 'rgba(255, 152, 0, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(0,0,0,0.1)'
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            }
                        }
                    }
                }
            });
        }
        
        // 对比图
        const ctxCompare = document.getElementById('chartCompare');
        if (ctxCompare) {
            this.charts.chartCompare = new Chart(ctxCompare, {
                type: 'bar',
                data: {
                    labels: ['13点', '14点'],
                    datasets: [{
                        label: '出现次数',
                        data: [0, 0],
                        backgroundColor: ['#2196f3', '#ff9800'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(0,0,0,0.1)'
                            }
                        }
                    }
                }
            });
        }
    }

    // 更新图表
    updateCharts() {
        const stats13 = this.data.stats13;
        const stats14 = this.data.stats14;
        
        // 更新13点图表
        if (this.charts.chart13 && stats13.missingRecords && stats13.missingRecords.length > 0) {
            const labels = [];
            const data = [];
            
            stats13.missingRecords.slice(-20).forEach((record, index) => {
                labels.push(`遗漏${index + 1}`);
                data.push(record.length);
            });
            
            this.charts.chart13.data.labels = labels;
            this.charts.chart13.data.datasets[0].data = data;
            this.charts.chart13.update();
        }
        
        // 更新14点图表
        if (this.charts.chart14 && stats14.missingRecords && stats14.missingRecords.length > 0) {
            const labels = [];
            const data = [];
            
            stats14.missingRecords.slice(-20).forEach((record, index) => {
                labels.push(`遗漏${index + 1}`);
                data.push(record.length);
            });
            
            this.charts.chart14.data.labels = labels;
            this.charts.chart14.data.datasets[0].data = data;
            this.charts.chart14.update();
        }
        
        // 更新对比图
        if (this.charts.chartCompare) {
            this.charts.chartCompare.data.datasets[0].data = [stats13.count, stats14.count];
            this.charts.chartCompare.update();
        }
    }

    // 设置自动更新
    setupAutoUpdate() {
        // 清除之前的定时器
        if (this.autoUpdateTimer) {
            clearInterval(this.autoUpdateTimer);
        }
        
        // 设置新的定时器
        const interval = this.settings.autoUpdate;
        if (interval > 0) {
            this.autoUpdateTimer = setInterval(() => {
                this.fetchData();
            }, interval * 1000);
            
            console.log(`自动更新已设置，间隔: ${interval}秒`);
        }
    }

    // 清除数据
    clearData() {
        if (confirm('确定要清除所有本地数据吗？')) {
            localStorage.removeItem('lotteryData');
            this.data.records = [];
            this.data.stats13 = {};
            this.data.stats14 = {};
            this.updateUI();
            this.showToast('数据已清除', 'success');
        }
    }

    // 公开方法
    fetchData() {
        return this.loadData().then(() => this.updateUI());
    }
}

// 全局变量
let app;

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    app = new LotteryStatsApp();
    
    // 暴露全局方法
    window.toggleMenu = () => app.toggleMenu();
    window.showSection = (sectionId) => app.showSection(sectionId);
    window.fetchData = () => app.fetchData();
    window.toggleDarkMode = () => app.toggleDarkMode();
    window.saveSettings = () => app.saveSettings();
    window.clearData = () => app.clearData();
    window.prevPage = () => app.prevPage();
    window.nextPage = () => app.nextPage();
    window.filterHistory = () => app.filterHistory();
    window.loadHistory = () => app.loadHistory();
});

// 注册Service Worker（PWA支持）
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').catch(error => {
            console.log('Service Worker 注册失败:', error);
        });
    });
}
