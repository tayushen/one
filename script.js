// 铁水罐管理系统
class TankManagementSystem {
    constructor() {
        this.tanks = this.loadTanks();
        this.init();
    }

    // 初始化系统
    init() {
        this.currentGroupIndex = 0;
        this.categoryGroups = [
            { categories: ['major', 'minor'] },
            { categories: ['minor', 'bottom'] },
            { categories: ['bottom', 'experimental'] },
            { categories: ['experimental', 'residual'] },
            { categories: ['residual', 'standby'] },
            { categories: ['standby', 'major'] }
        ];
        this.autoCarouselInterval = null;
        this.isAutoCarousel = true;
        this.isEditing = false;
        this.bindEvents();
        this.renderTanks();
        this.updateCarousel();
        this.startAutoCarousel();
    }

    // 绑定事件
    bindEvents() {
        // 添加铁水罐按钮
        document.getElementById('addTankBtn').addEventListener('click', () => {
            this.showAddModal();
        });

        // 导出数据按钮
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        // 导入数据按钮
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        // 导入文件选择
        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e);
        });

        // 模态框关闭按钮
        document.querySelector('.close').addEventListener('click', () => {
            this.hideAddModal();
        });

        // 取消按钮
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideAddModal();
        });

        // 表单提交
        document.getElementById('tankForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTank();
        });

        // 点击模态框外部关闭
        document.getElementById('addTankModal').addEventListener('click', (e) => {
            if (e.target.id === 'addTankModal') {
                this.hideAddModal();
            }
        });

        // 自动轮播开关
        const autoCarouselToggle = document.getElementById('autoCarouselToggle');
        if (autoCarouselToggle) {
            autoCarouselToggle.addEventListener('change', (e) => {
                this.toggleAutoCarousel(e.target.checked);
            });
        }

        // 悬停停止轮播
        const carouselContainer = document.querySelector('.carousel-container');
        if (carouselContainer) {
            carouselContainer.addEventListener('mouseenter', () => {
                this.pauseAutoCarousel();
            });
            
            carouselContainer.addEventListener('mouseleave', () => {
                if (this.isAutoCarousel) {
                    this.resumeAutoCarousel();
                }
            });
        }

        // 编辑数据时停止轮播
        const modal = document.getElementById('addTankModal');
        if (modal) {
            // 监听模态框显示事件
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                        if (modal.style.display === 'block') {
                            this.isEditing = true;
                            this.pauseAutoCarousel();
                        } else {
                            this.isEditing = false;
                            if (this.isAutoCarousel) {
                                this.resumeAutoCarousel();
                            }
                        }
                    }
                });
            });
            
            observer.observe(modal, { attributes: true });
        }
    }

    // 显示添加模态框
    showAddModal() {
        document.getElementById('addTankModal').style.display = 'block';
        document.getElementById('tankForm').reset();
    }

    // 隐藏添加模态框
    hideAddModal() {
        document.getElementById('addTankModal').style.display = 'none';
    }

    // 添加铁水罐
    addTank() {
        const tankNumber = document.getElementById('tankNumber').value.trim();
        const status = document.getElementById('tankStatus').value;
        const notes = document.getElementById('tankNotes').value.trim();

        // 验证输入
        if (!tankNumber) {
            alert('请输入罐号');
            return;
        }

        if (!status) {
            alert('请选择状态');
            return;
        }

        // 检查罐号是否已存在
        if (this.tanks.find(tank => tank.number === tankNumber)) {
            alert('该罐号已存在，请使用不同的罐号');
            return;
        }

        // 创建新铁水罐
        const newTank = {
            id: Date.now().toString(),
            number: tankNumber,
            status: status,
            notes: notes ? [{
                content: notes,
                createdAt: new Date().toISOString(),
                createdBy: '系统'
            }] : [],
            createdAt: new Date().toISOString()
        };

        this.tanks.push(newTank);
        this.saveTanks();
        this.renderTanks();
        this.hideAddModal();

        // 显示成功消息
        this.showMessage(`铁水罐 ${tankNumber} 添加成功`, 'success');
    }

    // 删除铁水罐
    deleteTank(tankId) {
        if (confirm('确定要删除这个铁水罐吗？')) {
            this.tanks = this.tanks.filter(tank => tank.id !== tankId);
            this.saveTanks();
            this.renderTanks();
            this.showMessage('铁水罐删除成功', 'success');
        }
    }

    // 渲染铁水罐
    renderTanks() {
        // 清空所有容器
        const containers = [
            'runningTanks',
            'majorRepairTanks1', 'majorRepairTanks2',
            'minorRepairTanks1', 'minorRepairTanks2',
            'bottomRepairTanks1', 'bottomRepairTanks2',
            'experimentalTanks1', 'experimentalTanks2',
            'residualTanks1', 'residualTanks2',
            'standbyTanks1', 'standbyTanks2'
        ];

        containers.forEach(containerId => {
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = '';
            }
        });

        // 按状态分组
        const tanksByStatus = {
            running: this.tanks.filter(tank => tank.status === 'running'),
            major: this.tanks.filter(tank => tank.status === 'major'),
            minor: this.tanks.filter(tank => tank.status === 'minor'),
            bottom: this.tanks.filter(tank => tank.status === 'bottom'),
            experimental: this.tanks.filter(tank => tank.status === 'experimental'),
            residual: this.tanks.filter(tank => tank.status === 'residual'),
            standby: this.tanks.filter(tank => tank.status === 'standby')
        };

        // 渲染每个状态的铁水罐到所有对应的容器
        this.renderTankGroup('runningTanks', tanksByStatus.running, 'running');
        
        // 大修状态渲染到两个容器
        this.renderTankGroup('majorRepairTanks1', tanksByStatus.major, 'major');
        this.renderTankGroup('majorRepairTanks2', tanksByStatus.major, 'major');
        
        // 中小修状态渲染到两个容器
        this.renderTankGroup('minorRepairTanks1', tanksByStatus.minor, 'minor');
        this.renderTankGroup('minorRepairTanks2', tanksByStatus.minor, 'minor');
        
        // 补底状态渲染到两个容器
        this.renderTankGroup('bottomRepairTanks1', tanksByStatus.bottom, 'bottom');
        this.renderTankGroup('bottomRepairTanks2', tanksByStatus.bottom, 'bottom');
        
        // 实验罐状态渲染到两个容器
        this.renderTankGroup('experimentalTanks1', tanksByStatus.experimental, 'experimental');
        this.renderTankGroup('experimentalTanks2', tanksByStatus.experimental, 'experimental');
        
        // 残铁罐状态渲染到两个容器
        this.renderTankGroup('residualTanks1', tanksByStatus.residual, 'residual');
        this.renderTankGroup('residualTanks2', tanksByStatus.residual, 'residual');
        
        // 备用罐状态渲染到两个容器
        this.renderTankGroup('standbyTanks1', tanksByStatus.standby, 'standby');
        this.renderTankGroup('standbyTanks2', tanksByStatus.standby, 'standby');

        // 更新状态标题显示数量
        this.updateStatusTitles(tanksByStatus);
    }

    // 更新状态标题显示数量
    updateStatusTitles(tanksByStatus) {
        // 更新运行中状态标题
        const runningTitle = document.querySelector('.status-title.running');
        if (runningTitle) {
            runningTitle.textContent = `在运行中的铁水罐 (${tanksByStatus.running.length})`;
        }

        // 更新轮播中的状态标题
        const statusMapping = {
            'major': '大修',
            'minor': '中小修',
            'bottom': '补底',
            'experimental': '实验罐',
            'residual': '残铁罐',
            'standby': '备用罐'
        };

        // 更新所有轮播分类标题
        Object.keys(statusMapping).forEach(status => {
            const titles = document.querySelectorAll(`.category-title.${status}`);
            titles.forEach(title => {
                title.textContent = `${statusMapping[status]} (${tanksByStatus[status].length})`;
            });
        });
    }

    // 渲染铁水罐组
    renderTankGroup(containerId, tanks, status) {
        const container = document.getElementById(containerId);
        
        if (tanks.length === 0) {
            container.innerHTML = '<div class="empty-state">暂无铁水罐</div>';
            return;
        }

        tanks.forEach(tank => {
            const tankCard = this.createTankCard(tank);
            container.appendChild(tankCard);
        });
    }

    // 创建铁水罐卡片
    createTankCard(tank) {
        const card = document.createElement('div');
        card.className = `tank-card ${tank.status}`;
            
        card.innerHTML = `
            <div class="tank-actions">
                <button class="delete-btn" onclick="tankSystem.deleteTank('${tank.id}')">×</button>
            </div>
            <div class="tank-number">${tank.number}</div>
        `;
        
        // 添加双击显示详情功能
        let clickTimer = null;
        card.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-btn')) {
                return; // 点击删除按钮时不触发双击事件
            }
            
            if (clickTimer === null) {
                clickTimer = setTimeout(() => {
                    clickTimer = null;
                }, 300); // 300ms内没有第二次点击，则认为是单击
            } else {
                clearTimeout(clickTimer);
                clickTimer = null;
                // 双击事件 - 显示详情卡片
                this.showTankDetail(tank);
            }
        });
        
        // 添加悬停显示备注功能
        let hoverTimeout = null;
        let tooltip = null;
        
        card.addEventListener('mouseenter', (e) => {
            // 获取最新备注内容
            const latestNote = tank.notes && tank.notes.length > 0 
                ? tank.notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0].content
                : '暂无备注';
            
            if (latestNote !== '暂无备注') {
                hoverTimeout = setTimeout(() => {
                    // 创建工具提示
                    tooltip = document.createElement('div');
                    tooltip.className = 'tank-tooltip';
                    tooltip.innerHTML = `
                        <div class="tooltip-content">
                            <div class="tooltip-header">${tank.number} - 备注</div>
                            <div class="tooltip-note">${latestNote}</div>
                        </div>
                    `;
                    
                    // 定位工具提示 - 修正位置计算
                    const rect = card.getBoundingClientRect();
                    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
                    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
                    
                    // 计算卡片中心位置
                    const cardCenterX = rect.left + rect.width / 2 + scrollX;
                    const cardTop = rect.top + scrollY;
                    
                    tooltip.style.position = 'absolute';
                    tooltip.style.left = `${cardCenterX}px`;
                    tooltip.style.top = `${cardTop - 10}px`;
                    tooltip.style.transform = 'translateX(-50%) translateY(-100%)';
                    tooltip.style.zIndex = '1000';
                    
                    document.body.appendChild(tooltip);
                }, 500); // 500ms延迟显示
            }
        });
        
        card.addEventListener('mouseleave', () => {
            if (hoverTimeout) {
                clearTimeout(hoverTimeout);
                hoverTimeout = null;
            }
            if (tooltip) {
                tooltip.remove();
                tooltip = null;
            }
        });
        
        return card;
    }

    // 显示铁水罐详情
    showTankDetail(tank) {
        const statusText = {
            'running': '在运行中',
            'major': '大修',
            'minor': '中小修',
            'bottom': '补底',
            'experimental': '实验罐',
            'residual': '残铁罐',
            'standby': '备用罐'
        };
        
        // 获取最新备注内容
        const latestNote = tank.notes && tank.notes.length > 0 
            ? tank.notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0].content
            : '暂无备注';
        
        const detailHtml = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3>铁水罐详情 - ${tank.number}</h3>
                    <span class="close">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="detail-info">
                        <div class="detail-item">
                            <label>罐号:</label>
                            <span>${tank.number}</span>
                        </div>
                        <div class="detail-item">
                            <label>状态:</label>
                            <span class="status-badge ${tank.status}">${statusText[tank.status]}</span>
                        </div>
                        <div class="detail-item">
                            <label>创建时间:</label>
                            <span>${new Date(tank.createdAt).toLocaleString('zh-CN')}</span>
                        </div>
                    </div>
                    
                    <div class="notes-section">
                        <h4>备注信息</h4>
                        <div class="note-display">
                            <div class="note-content-display" id="noteContentDisplay">${latestNote}</div>
                            <div class="note-actions">
                                <button type="button" class="btn btn-primary" id="editNoteBtn" onclick="tankSystem.toggleEditNote('${tank.id}')">修改备注</button>
                                <button type="button" class="btn btn-secondary" onclick="tankSystem.closeDetailModal()">关闭</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const detailModal = document.createElement('div');
        detailModal.id = 'detailModal';
        detailModal.className = 'modal';
        detailModal.innerHTML = detailHtml;
        document.body.appendChild(detailModal);
        
        // 绑定关闭事件
        detailModal.querySelector('.close').addEventListener('click', () => {
            this.closeDetailModal();
        });
        
        detailModal.addEventListener('click', (e) => {
            if (e.target.id === 'detailModal') {
                this.closeDetailModal();
            }
        });
        
        detailModal.style.display = 'block';
    }

    // 切换编辑/保存备注状态
    toggleEditNote(tankId) {
        const detailModal = document.getElementById('detailModal');
        if (!detailModal) {
            alert('详情页面未找到');
            return;
        }
        
        const noteDisplay = detailModal.querySelector('#noteContentDisplay');
        const editBtn = detailModal.querySelector('#editNoteBtn');
        
        if (!noteDisplay || !editBtn) {
            alert('页面元素未找到');
            return;
        }
        
        // 检查当前状态
        if (editBtn.textContent === '修改备注') {
            // 切换到编辑状态 - 停止轮播
            this.isEditing = true;
            this.pauseAutoCarousel();
            
            const currentContent = noteDisplay.textContent;
            noteDisplay.innerHTML = `<textarea id="noteEditInput" style="width: 100%; height: 100px; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">${currentContent}</textarea>`;
            editBtn.textContent = '保存';
        } else {
            // 切换到保存状态
            const noteInput = detailModal.querySelector('#noteEditInput');
            if (!noteInput) {
                alert('输入框未找到');
                return;
            }
            
            const noteContent = noteInput.value.trim();
            
            // 允许备注内容为空值
            
            const tank = this.tanks.find(t => t.id === tankId);
            if (!tank) {
                alert('铁水罐不存在');
                return;
            }
            
            // 创建新备注
            const newNote = {
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                content: noteContent,
                createdAt: new Date().toISOString(),
                createdBy: '用户'
            };
            
            if (!tank.notes) {
                tank.notes = [];
            }
            
            // 添加新备注
            tank.notes.push(newNote);
            this.saveTanks();
            
            // 切换回显示状态 - 恢复轮播
            noteDisplay.textContent = noteContent;
            editBtn.textContent = '修改备注';
            this.isEditing = false;
            if (this.isAutoCarousel) {
                this.resumeAutoCarousel();
            }
            
            this.showMessage('备注保存成功', 'success');
        }
    }

    // 关闭详情模态框
    closeDetailModal() {
        const detailModal = document.getElementById('detailModal');
        if (detailModal) {
            detailModal.remove();
        }
    }

    // 导出数据
    exportData() {
        if (this.tanks.length === 0) {
            alert('没有数据可导出');
            return;
        }

        const dataStr = JSON.stringify(this.tanks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `铁水罐数据_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        this.showMessage('数据导出成功', 'success');
    }

    // 导入数据
    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                console.log('开始导入数据...');
                const importedData = JSON.parse(e.target.result);
                console.log('解析的导入数据:', importedData);
                
                // 验证数据格式
                if (!Array.isArray(importedData)) {
                    throw new Error('数据格式不正确：需要数组格式');
                }

                // 处理混合格式数据
                const processedData = this.processImportedData(importedData);
                console.log('处理后的数据:', processedData);

                // 验证每个对象的结构
                const isValid = processedData.every((item, index) => {
                    const isValidItem = item && 
                        typeof item === 'object' &&
                        item.number && 
                        typeof item.number === 'string' &&
                        item.status && 
                        typeof item.status === 'string' &&
                        // notes字段可以是字符串、数组、undefined或null
                        (item.notes === undefined || 
                         item.notes === null ||
                         typeof item.notes === 'string' || 
                         Array.isArray(item.notes));
                    
                    if (!isValidItem) {
                        console.error(`第${index + 1}个数据项验证失败:`, item);
                        console.error('验证失败的项目详情:', {
                            number: item.number,
                            status: item.status,
                            notes: item.notes,
                            notesType: typeof item.notes,
                            isArray: Array.isArray(item.notes)
                        });
                    }
                    return isValidItem;
                });

                if (!isValid) {
                    throw new Error('数据格式不正确：请检查number、status字段和notes字段格式');
                }

                // 合并数据（避免重复罐号）
                const existingNumbers = new Set(this.tanks.map(tank => tank.number));
                const newTanks = processedData.filter(tank => !existingNumbers.has(tank.number));
                
                if (newTanks.length === 0) {
                    alert('没有新的铁水罐数据可导入');
                    return;
                }

                console.log('准备导入的新数据:', newTanks);

                // 为新数据确保notes字段格式正确（保留原有的ID和createdAt）
                newTanks.forEach(tank => {
                    // 保留原有的ID和createdAt，只处理notes字段
                    if (!tank.id) {
                        tank.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
                    }
                    if (!tank.createdAt) {
                        tank.createdAt = new Date().toISOString();
                    }
                    
                    // 确保notes字段格式正确
                    if (!tank.notes || tank.notes === null) {
                        tank.notes = [];
                    } else if (typeof tank.notes === 'string') {
                        // 如果notes是字符串，转换为数组格式
                        tank.notes = tank.notes ? [{
                            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                            content: tank.notes,
                            createdAt: tank.createdAt || new Date().toISOString(),
                            createdBy: '系统'
                        }] : [];
                    } else if (Array.isArray(tank.notes)) {
                        // 确保数组中的每个备注都有ID
                        tank.notes = tank.notes.map(note => {
                            if (!note.id) {
                                note.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
                            }
                            return note;
                        });
                    }
                });

                this.tanks = [...this.tanks, ...newTanks];
                this.saveTanks();
                this.renderTanks();
                
                this.showMessage(`成功导入 ${newTanks.length} 个铁水罐`, 'success');
                
            } catch (error) {
                console.error('导入错误详情:', error);
                alert('导入失败：' + error.message + '\n请打开浏览器控制台查看详细错误信息');
            }
        };

        reader.readAsText(file);
        event.target.value = ''; // 重置文件输入
    }

    // 处理导入数据的混合格式
    processImportedData(data) {
        const processedData = [];
        
        data.forEach(item => {
            // 处理数组格式: ["2", {object}]
            if (Array.isArray(item) && item.length === 2 && typeof item[1] === 'object') {
                const tankData = item[1];
                
                // 转换状态值为英文
                tankData.status = this.convertStatusToEnglish(tankData.status);
                
                // 处理remark字段到notes字段
                if (tankData.remark && !tankData.notes) {
                    tankData.notes = tankData.remark;
                    delete tankData.remark;
                }
                
                // 处理createTime字段到createdAt字段
                if (tankData.createTime && !tankData.createdAt) {
                    tankData.createdAt = new Date(tankData.createTime).toISOString();
                    delete tankData.createTime;
                }
                
                processedData.push(tankData);
            }
            // 处理对象格式: {id: "...", number: "...", ...}
            else if (typeof item === 'object' && item.number) {
                // 转换状态值为英文
                item.status = this.convertStatusToEnglish(item.status);
                processedData.push(item);
            }
        });
        
        return processedData;
    }

    // 转换状态值为英文
    convertStatusToEnglish(status) {
        const statusMap = {
            '运行': 'running',
            '大修': 'major',
            '中小修': 'minor',
            '补底': 'bottom',
            '实验罐': 'experimental',
            '残铁罐': 'residual',
            '备用罐': 'standby'
        };
        
        return statusMap[status] || status;
    }

    // 保存数据到localStorage
    saveTanks() {
        localStorage.setItem('tankManagementData', JSON.stringify(this.tanks));
    }

    // 从localStorage加载数据
    loadTanks() {
        const savedData = localStorage.getItem('tankManagementData');
        if (savedData) {
            try {
                let tanks = JSON.parse(savedData);
                // 数据迁移：将旧格式的备注转换为新格式
                tanks = this.migrateTankData(tanks);
                return tanks;
            } catch (error) {
                console.error('加载数据失败:', error);
                return [];
            }
        }
        return [];
    }

    // 数据迁移：将旧格式的备注转换为新格式
    migrateTankData(tanks) {
        return tanks.map(tank => {
            // 如果备注是字符串格式，转换为数组格式
            if (typeof tank.notes === 'string') {
                const oldNotes = tank.notes;
                tank.notes = oldNotes ? [{
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    content: oldNotes,
                    createdAt: tank.createdAt || new Date().toISOString(),
                    createdBy: '系统'
                }] : [];
            }
            // 确保notes字段存在并为旧备注添加ID
            if (!tank.notes) {
                tank.notes = [];
            } else {
                // 为没有ID的旧备注添加ID
                tank.notes = tank.notes.map(note => {
                    if (!note.id) {
                        note.id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
                    }
                    return note;
                });
            }
            return tank;
        });
    }

    // 轮播功能 - 下一个分类组
    nextCategory() {
        this.currentGroupIndex = (this.currentGroupIndex + 1) % this.categoryGroups.length;
        this.updateCarousel();
    }

    // 轮播功能 - 上一个分类组
    prevCategory() {
        this.currentGroupIndex = (this.currentGroupIndex - 1 + this.categoryGroups.length) % this.categoryGroups.length;
        this.updateCarousel();
    }

    // 更新轮播显示
    updateCarousel() {
        const groups = document.querySelectorAll('.maintenance-categories-carousel .category-group');
        
        // 更新所有分类组的显示状态
        groups.forEach((group, index) => {
            group.classList.remove('active', 'prev', 'next');
            
            if (index === this.currentGroupIndex) {
                group.classList.add('active');
            } else if (index === (this.currentGroupIndex - 1 + this.categoryGroups.length) % this.categoryGroups.length) {
                group.classList.add('prev');
            } else if (index === (this.currentGroupIndex + 1) % this.categoryGroups.length) {
                group.classList.add('next');
            }
        });

        // 更新指示器
        const carouselCounter = document.querySelector('.carousel-counter');
        
        if (carouselCounter) {
            carouselCounter.textContent = `${this.currentGroupIndex + 1}/${this.categoryGroups.length}`;
        }
    }

    // 开始自动轮播
    startAutoCarousel() {
        if (this.autoCarouselInterval) {
            clearInterval(this.autoCarouselInterval);
        }
        
        this.autoCarouselInterval = setInterval(() => {
            if (this.isAutoCarousel && !this.isEditing) {
                this.nextCategory();
            }
        }, 5000); // 5秒切换一次
    }

    // 暂停自动轮播
    pauseAutoCarousel() {
        if (this.autoCarouselInterval) {
            clearInterval(this.autoCarouselInterval);
            this.autoCarouselInterval = null;
        }
    }

    // 恢复自动轮播
    resumeAutoCarousel() {
        if (this.isAutoCarousel && !this.autoCarouselInterval) {
            this.startAutoCarousel();
        }
    }

    // 切换自动轮播状态
    toggleAutoCarousel(enabled) {
        this.isAutoCarousel = enabled;
        if (enabled && !this.isEditing) {
            this.startAutoCarousel();
        } else {
            this.pauseAutoCarousel();
        }
    }

    // 显示消息
    showMessage(message, type = 'info') {
        // 创建消息元素
        const messageEl = document.createElement('div');
        messageEl.className = `message message-${type}`;
        messageEl.textContent = message;
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: bold;
            z-index: 1001;
            animation: slideInRight 0.3s ease;
            max-width: 300px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        `;

        if (type === 'success') {
            messageEl.style.background = 'linear-gradient(45deg, #27ae60, #2ecc71)';
        } else if (type === 'error') {
            messageEl.style.background = 'linear-gradient(45deg, #e74c3c, #c0392b)';
        } else {
            messageEl.style.background = 'linear-gradient(45deg, #3498db, #2980b9)';
        }

        document.body.appendChild(messageEl);

        // 3秒后自动移除
        setTimeout(() => {
            messageEl.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.parentNode.removeChild(messageEl);
                }
            }, 300);
        }, 3000);
    }
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 初始化系统
const tankSystem = new TankManagementSystem();
