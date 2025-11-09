// DOM 元素引用
const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('file-input');
const uploadButton = document.getElementById('upload-button');
const startUploadButton = document.getElementById('start-upload');
const uploadedFiles = document.getElementById('uploaded-files');
const sharedLinks = document.getElementById('shared-links');
const storageType = document.getElementById('storage-type');
const compressionType = document.getElementById('compression-type');
const secondaryCompression = document.getElementById('secondary-compression');
const passwordProtect = document.getElementById('password-protect');
const sharePassword = document.getElementById('share-password');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const closeModal = document.querySelector('.close');

// 全局变量
let selectedFiles = [];
let githubToken = '';
let githubRepo = '';
let githubUser = '';
let currentUploads = {};

// 初始化函数
function init() {
    // 设置事件监听器
    setupEventListeners();
    
    // 加载保存的数据
    loadUserData();
    
    // 检查是否需要显示授权页面
    if (!githubToken) {
        showAuthorizationPrompt();
    }
    
    // 初始加载文件列表
    loadFileList();
}

// 设置事件监听器
function setupEventListeners() {
    // 拖放功能
    dropArea.addEventListener('dragover', handleDragOver);
    dropArea.addEventListener('dragleave', handleDragLeave);
    dropArea.addEventListener('drop', handleDrop);
    
    // 文件选择
    uploadButton.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);
    
    // 上传按钮
    startUploadButton.addEventListener('click', handleUpload);
    
    // 密码保护切换
    passwordProtect.addEventListener('change', () => {
        sharePassword.disabled = !passwordProtect.checked;
    });
    
    // 模态框
    closeModal.addEventListener('click', closeModalWindow);
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModalWindow();
    });
    
    // 键盘事件
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModalWindow();
    });
}

// 拖放处理函数
function handleDragOver(e) {
    e.preventDefault();
    dropArea.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    dropArea.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    dropArea.classList.remove('drag-over');
    
    if (e.dataTransfer.files.length) {
        handleFiles(e.dataTransfer.files);
    }
}

// 文件选择处理
function handleFileSelect(e) {
    handleFiles(e.target.files);
}

// 处理选择的文件
function handleFiles(files) {
    selectedFiles = Array.from(files);
    
    // 显示文件预览
    showFilePreview();
    
    // 启用上传按钮
    startUploadButton.disabled = false;
}

// 显示文件预览
function showFilePreview() {
    const previewContainer = document.createElement('div');
    previewContainer.className = 'preview-container';
    
    selectedFiles.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.dataset.index = index;
        
        const fileInfo = document.createElement('div');
        fileInfo.className = 'file-info';
        
        const fileName = document.createElement('div');
        fileName.className = 'file-name';
        fileName.textContent = file.name;
        
        const fileMeta = document.createElement('div');
        fileMeta.className = 'file-meta';
        fileMeta.textContent = `${formatFileSize(file.size)} • ${formatDate(file.lastModifiedDate)}`;
        
        // 进度条容器
        const progressContainer = document.createElement('div');
        progressContainer.className = 'progress-container';
        progressContainer.innerHTML = `
            <div class="progress-bar">
                <div class="progress-fill" style="width: 0%"></div>
            </div>
            <div class="progress-text">等待上传</div>
        `;
        
        // 操作按钮
        const fileActions = document.createElement('div');
        fileActions.className = 'file-actions';
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'action-btn';
        removeBtn.innerHTML = '<i class="fas fa-trash-alt"></i> 移除';
        removeBtn.addEventListener('click', () => {
            // 从数组中移除文件
            selectedFiles.splice(index, 1);
            // 重新显示预览
            showFilePreview();
            // 如果没有文件了，禁用上传按钮
            if (selectedFiles.length === 0) {
                startUploadButton.disabled = true;
            }
        });
        
        fileActions.appendChild(removeBtn);
        fileInfo.appendChild(fileName);
        fileInfo.appendChild(fileMeta);
        fileItem.appendChild(fileInfo);
        fileItem.appendChild(progressContainer);
        fileItem.appendChild(fileActions);
        previewContainer.appendChild(fileItem);
    });
    
    // 清除之前的预览
    while (uploadedFiles.firstChild) {
        uploadedFiles.removeChild(uploadedFiles.firstChild);
    }
    
    uploadedFiles.appendChild(previewContainer);
}

// 处理上传
async function handleUpload() {
    if (!selectedFiles.length) {
        showNotification('请先选择文件', 'error');
        return;
    }
    
    try {
        // 使用Promise方式检查并获取GitHub授权信息
        await showAuthorizationPrompt();
        
        // 禁用上传按钮
        startUploadButton.disabled = true;
        startUploadButton.innerHTML = '<span class="loading"></span> 正在准备上传...';
    } catch (authError) {
        console.error('授权失败:', authError);
        startUploadButton.disabled = false;
        startUploadButton.innerHTML = '开始上传';
        throw authError;
    }
    
    try {
        // 重置当前上传状态
        currentUploads = {};
        
        // 处理文件压缩（模拟，实际需要在服务器端实现）
        startUploadButton.innerHTML = '<span class="loading"></span> 处理文件中...';
        showNotification('正在处理文件...', 'info');
        const processedFiles = await processFiles(selectedFiles);
        
        // 为已压缩的文件更新UI显示压缩信息
        processedFiles.forEach((file, index) => {
            const fileItem = document.querySelector(`.file-item[data-index="${index}"]`);
            if (fileItem && file.compressed) {
                const compressionInfo = document.createElement('div');
                compressionInfo.className = 'compression-info-text';
                compressionInfo.textContent = `压缩: ${file.compressionType} ${file.secondaryCompressed ? `(二次压缩-${file.secondaryCompressionLevel})` : ''} - 压缩率: ${file.compressionRatio}`;
                
                const progressContainer = fileItem.querySelector('.progress-container');
                if (progressContainer) {
                    progressContainer.parentNode.insertBefore(compressionInfo, progressContainer);
                }
            }
        });
        
        // 上传到GitHub
        startUploadButton.innerHTML = '<span class="loading"></span> 上传中...';
        const uploadResults = await Promise.all(
            processedFiles.map((file, index) => uploadWithProgress(file, index))
        );
        
        // 创建分享链接
        const shareLinks = createShareLinks(uploadResults);
        
        // 保存文件信息到本地存储
        saveFileInfo(shareLinks);
        
        // 更新文件列表
        loadFileList();
        
        showNotification('所有文件上传成功！', 'success');
        
        // 显示分享链接模态框
        showShareLinksModal(shareLinks);
        
    } catch (error) {
        console.error('上传失败:', error);
        showNotification(`上传失败: ${error.message}`, 'error');
    } finally {
        // 重置上传按钮
        startUploadButton.innerHTML = '开始上传';
        startUploadButton.disabled = false;
        
        // 清空选择的文件
        selectedFiles = [];
        fileInput.value = '';
        
        // 清空当前上传状态
        currentUploads = {};
    }
}

// 带进度显示的上传函数
async function uploadWithProgress(file, index) {
    return new Promise(async (resolve, reject) => {
        // 设置上传状态
        currentUploads[index] = {
            progress: 0,
            status: 'preparing'
        };
        
        // 更新UI显示准备状态
        updateProgressUI(index, 0, '准备上传...');
        
        try {
            // 先进行文件处理（压缩等）
            currentUploads[index].status = 'processing';
            updateProgressUI(index, 10, '处理文件...');
            
            // 模拟文件处理延迟
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // 更新进度为20%（处理完成）
            updateProgressUI(index, 20, '准备上传...');
            
            // 设置进度更新间隔
            const updateInterval = setInterval(() => {
                if (currentUploads[index] && currentUploads[index].progress < 90) {
                    // 缓慢增加进度，为实际API调用留出空间
                    const increment = Math.random() * 5;
                    currentUploads[index].progress = Math.min(
                        currentUploads[index].progress + increment,
                        90
                    );
                    updateProgressUI(index, currentUploads[index].progress, `上传中: ${Math.round(currentUploads[index].progress)}%`);
                }
            }, 200);
            
            // 执行实际的GitHub上传
            currentUploads[index].status = 'uploading';
            let uploadResult;
            
            try {
                if (storageType.value === 'repository') {
                    uploadResult = await uploadToRepository(file);
                } else {
                    uploadResult = await createRelease(file);
                }
                
                // 上传成功，更新进度到100%
                clearInterval(updateInterval);
                updateProgressUI(index, 100, '上传完成');
                
                // 稍微延迟以显示完成状态
                setTimeout(() => {
                    resolve(uploadResult);
                }, 300);
                
            } catch (error) {
                // 上传失败
                clearInterval(updateInterval);
                updateProgressUI(index, 0, '上传失败', true);
                reject(error);
            }
            
        } catch (error) {
            // 文件处理失败
            updateProgressUI(index, 0, '处理失败', true);
            reject(error);
        }
    });
}

// 更新进度UI
function updateProgressUI(index, progress, text, isError = false) {
    const fileItem = document.querySelector(`.file-item[data-index="${index}"]`);
    if (!fileItem) return;
    
    const progressBar = fileItem.querySelector('.progress-fill');
    const progressText = fileItem.querySelector('.progress-text');
    
    if (progressBar) {
        progressBar.style.width = `${progress}%`;
        // 如果是错误状态，改变进度条颜色
        if (isError) {
            progressBar.style.background = '#f56565';
        } else {
            progressBar.style.background = ''; // 恢复默认渐变色
        }
    }
    
    if (progressText) {
        progressText.textContent = text;
        if (isError) {
            progressText.style.color = '#f56565';
        } else {
            progressText.style.color = ''; // 恢复默认颜色
        }
    }
}

// 获取压缩相关DOM元素
// 注意：compressionType已在文件顶部声明，这里不再重复声明
const enableSecondaryCompression = document.getElementById('secondary-compression');
const secondaryCompressionType = document.getElementById('secondaryCompressionType');
const secondaryCompressionMethod = document.getElementById('secondary-compression-method');

// 初始化压缩选项状态
toggleSecondaryCompressionOptions();

// 切换二次压缩选项显示
function toggleSecondaryCompressionOptions() {
    secondaryCompressionType.style.display = enableSecondaryCompression.checked ? 'block' : 'none';
}

// 事件监听器 - 二次压缩选项变更
enableSecondaryCompression.addEventListener('change', toggleSecondaryCompressionOptions);

// 处理文件压缩（前端模拟）
async function processFiles(files) {
    const isCompressionEnabled = compressionType.value !== 'none';
    const compressionFormat = compressionType.value;
    const isSecondaryCompressionEnabled = enableSecondaryCompression.checked;
    const secondaryCompressionLevel = isSecondaryCompressionEnabled ? secondaryCompressionMethod.value : null;
    
    console.log('Processing files for compression...', {
        files,
        compressionEnabled: isCompressionEnabled,
        format: compressionFormat,
        secondaryCompression: isSecondaryCompressionEnabled,
        secondaryLevel: secondaryCompressionLevel
    });
    
    // 如果没有启用压缩，直接返回原文件信息
    if (!isCompressionEnabled || compressionFormat === 'none') {
        return files.map(file => ({
            ...file,
            compressed: false,
            compressionType: 'none',
            secondaryCompressed: false,
            compressedSize: file.size
        }));
    }
    
    // 模拟压缩过程，根据选择的压缩格式和二次压缩选项计算压缩率
    let baseCompressionRatio = 1.0;
    let secondaryCompressionMultiplier = 1.0;
    
    // 根据压缩格式确定基础压缩率
    switch(compressionFormat) {
        case 'zip':
            baseCompressionRatio = 0.7 + Math.random() * 0.2; // 70-90%的原始大小
            break;
        case 'tar':
            baseCompressionRatio = 0.65 + Math.random() * 0.2; // 65-85%的原始大小
            break;
        case '7z':
            baseCompressionRatio = 0.6 + Math.random() * 0.15; // 60-75%的原始大小
            break;
    }
    
    // 根据二次压缩级别调整压缩率
    if (isSecondaryCompressionEnabled) {
        switch(secondaryCompressionLevel) {
            case 'high':
                secondaryCompressionMultiplier = 0.8 + Math.random() * 0.1; // 额外压缩10-20%
                break;
            case 'balanced':
                secondaryCompressionMultiplier = 0.85 + Math.random() * 0.1; // 额外压缩5-15%
                break;
            case 'fast':
                secondaryCompressionMultiplier = 0.9 + Math.random() * 0.1; // 额外压缩0-10%
                break;
            default:
                secondaryCompressionMultiplier = 0.85 + Math.random() * 0.1; // 默认平衡模式
        }
    }
    
    // 计算最终压缩率
    const finalCompressionRatio = baseCompressionRatio * secondaryCompressionMultiplier;
    
    // 根据压缩级别模拟处理延迟
    let processingDelay = 1000; // 基础延迟1秒
    if (isSecondaryCompressionEnabled) {
        switch(secondaryCompressionLevel) {
            case 'high':
                processingDelay += 3000; // 高压缩额外3秒
                break;
            case 'balanced':
                processingDelay += 1500; // 平衡压缩额外1.5秒
                break;
            case 'fast':
                processingDelay += 500; // 快速压缩额外0.5秒
                break;
            default:
                processingDelay += 1500; // 默认平衡模式
        }
    }
    
    // 模拟压缩处理时间
    return new Promise((resolve) => {
        setTimeout(() => {
            const processedFiles = files.map(file => {
                // 保存原始文件引用，用于后续上传
                const originalFile = file;
                
                // 确定压缩后的文件名
                let compressedFileName = file.name;
                if (compressionFormat !== 'none') {
                    // 移除原扩展名（如果有）
                    const nameWithoutExt = file.name.lastIndexOf('.') > 0 
                        ? file.name.substring(0, file.name.lastIndexOf('.')) 
                        : file.name;
                    
                    // 添加压缩扩展名
                    switch(compressionFormat) {
                        case 'zip':
                            compressedFileName = `${nameWithoutExt}.zip`;
                            break;
                        case 'tar':
                            compressedFileName = `${nameWithoutExt}.tar.gz`;
                            break;
                        case '7z':
                            compressedFileName = `${nameWithoutExt}.7z`;
                            break;
                    }
                }
                
                return {
                    ...file,
                    compressed: true,
                    compressionType: compressionFormat,
                    secondaryCompressed: isSecondaryCompressionEnabled,
                    secondaryCompressionLevel,
                    compressedSize: Math.floor(file.size * finalCompressionRatio),
                    compressionRatio: finalCompressionRatio.toFixed(2),
                    originalName: file.name,
                    originalFile: originalFile, // 保存原始文件引用
                    name: compressedFileName
                };
            });
            resolve(processedFiles);
        }, processingDelay);
    });
}

// 上传到GitHub
async function uploadToGitHub(files) {
    const results = [];
    
    for (const file of files) {
        try {
            let uploadResult;
            
            if (storageType.value === 'repository') {
                // 上传到仓库
                uploadResult = await uploadToRepository(file);
            } else {
                // 发表版本
                uploadResult = await createRelease(file);
            }
            
            results.push(uploadResult);
        } catch (error) {
            console.error(`上传文件 ${file.name} 失败:`, error);
            throw new Error(`上传文件 ${file.name} 失败: ${error.message || '未知错误'}`);
        }
    }
    
    return results;
}

// 检查并创建GitHub仓库中的文件夹
async function ensureFolderExists(folderPath) {
    try {
        // 检查文件夹是否存在
        const checkUrl = `https://api.github.com/repos/${githubUser}/${githubRepo}/contents/${folderPath}`;
        const response = await axios.get(checkUrl, {
            headers: {
                'Authorization': `token ${githubToken}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        return true; // 文件夹已存在
    } catch (error) {
        // 如果是404错误，表示文件夹不存在，尝试创建
        if (error.response && error.response.status === 404) {
            try {
                // 创建文件夹（在GitHub中，创建文件夹需要上传一个占位文件）
                const placeholderUrl = `https://api.github.com/repos/${githubUser}/${githubRepo}/contents/${folderPath}.gitkeep`;
                await axios.put(placeholderUrl, {
                    message: `Create folder: ${folderPath}`,
                    content: '', // 空内容
                    branch: 'main'
                }, {
                    headers: {
                        'Authorization': `token ${githubToken}`,
                        'Accept': 'application/vnd.github.v3+json'
                    }
                });
                console.log(`文件夹 ${folderPath} 创建成功`);
                return true;
            } catch (createError) {
                console.error(`创建文件夹失败:`, createError);
                // 如果创建文件夹也失败，我们仍然尝试直接上传文件，因为GitHub API可能会自动创建路径
                return false;
            }
        }
        console.error(`检查文件夹失败:`, error);
        // 其他错误情况下也尝试直接上传
        return false;
    }
}

// 上传文件到GitHub仓库
async function uploadToRepository(file) {
    try {
        // 验证token和仓库信息
        if (!githubUser || !githubRepo || !githubToken) {
            throw new Error('GitHub授权信息不完整，请重新授权');
        }

        // 生成文件名（添加时间戳避免覆盖）
        const timestamp = new Date().getTime();
        const fileName = `${timestamp}_${file.name}`;
        
        // 指定文件夹路径
        const folderPath = 'gitcloud_uploads/';
        
        // 尝试确保文件夹存在
        await ensureFolderExists(folderPath);
        
        // 获取文件内容（Base64编码）
        const fileContent = await readFileAsBase64(file);
        
        // 构建API URL，包含文件夹路径
        const apiUrl = `https://api.github.com/repos/${githubUser}/${githubRepo}/contents/${folderPath}${fileName}`;
        
        // 准备请求数据
        const requestData = {
            message: `Upload file: ${file.name}`,
            content: fileContent,
            branch: 'main' // 使用main分支
        };
        
        console.log(`尝试上传到: ${apiUrl}`);
        
        // 发送请求到GitHub API
        const response = await axios.put(apiUrl, requestData, {
            headers: {
                'Authorization': `token ${githubToken}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            }
        });
        
        // 构建返回结果
        return {
            id: response.data.sha.substring(0, 8), // 使用部分SHA作为ID
            fileName: file.name,
            originalName: file.name,
            size: file.size,
            compressedSize: file.compressed ? Math.floor(file.size * 0.7) : file.size,
            compressionType: file.compressionType,
            secondaryCompressed: file.secondaryCompressed,
            uploadDate: new Date().toISOString(),
            storageType: 'repository',
            hasPassword: passwordProtect.checked,
            password: passwordProtect.checked ? sharePassword.value : null,
            githubUrl: response.data.html_url,
            downloadUrl: response.data.download_url
        };
    } catch (error) {
        // 改进错误处理，提供更详细的错误信息
        let errorMessage = 'GitHub仓库上传失败';
        if (error.response) {
            // 服务器返回了错误响应
            errorMessage += `: ${error.response.status} ${error.response.statusText}`;
            if (error.response.data && error.response.data.message) {
                errorMessage += ` - ${error.response.data.message}`;
            }
            // 针对403错误提供更具体的建议
            if (error.response.status === 403) {
                errorMessage += '\n请检查您的GitHub Token是否具有足够的权限（需要repo权限），并且您有仓库的写入权限。';
            }
        } else if (error.request) {
            // 请求已发送但没有收到响应
            errorMessage += ': 无法连接到GitHub服务器，请检查网络连接';
        } else {
            // 其他错误
            errorMessage += `: ${error.message || '未知错误'}`;
        }
        console.error(errorMessage, error);
        throw new Error(errorMessage);
    }
}

// 创建GitHub Release并上传文件
async function createRelease(file) {
    try {
        // 生成版本号和文件名
        const timestamp = new Date().getTime();
        const version = `v${new Date().getFullYear()}.${new Date().getMonth() + 1}.${timestamp}`;
        const fileName = file.name;
        
        // 1. 先创建Release
        const releaseResponse = await axios.post(
            `https://api.github.com/repos/${githubUser}/${githubRepo}/releases`,
            {
                tag_name: version,
                name: `Release ${version}`,
                body: `Uploaded file: ${file.name}`,
                draft: false,
                prerelease: false
            },
            {
                headers: {
                    'Authorization': `token ${githubToken}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            }
        );
        
        // 2. 获取上传URL
        const uploadUrl = releaseResponse.data.upload_url
            .replace('{?name,label}', `?name=${encodeURIComponent(fileName)}`);
        
        // 3. 上传文件（使用原始文件对象）
        const fileToUpload = file.originalFile || file;
        
        // 注意：由于浏览器限制，直接在前端上传大文件到GitHub Release可能会有问题
        // 这里我们使用一个简化的方法，实际项目可能需要后端支持
        const assetResponse = await axios.post(uploadUrl, fileToUpload, {
            headers: {
                'Authorization': `token ${githubToken}`,
                'Content-Type': file.type || 'application/octet-stream',
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        
        // 构建返回结果
        return {
            id: releaseResponse.data.id.toString(),
            fileName: file.name,
            originalName: file.name,
            size: file.size,
            compressedSize: file.compressed ? Math.floor(file.size * 0.7) : file.size,
            compressionType: file.compressionType,
            secondaryCompressed: file.secondaryCompressed,
            uploadDate: new Date().toISOString(),
            storageType: 'release',
            hasPassword: passwordProtect.checked,
            password: passwordProtect.checked ? sharePassword.value : null,
            githubUrl: releaseResponse.data.html_url,
            downloadUrl: assetResponse.data.browser_download_url
        };
    } catch (error) {
        console.error('GitHub Release创建失败:', error);
        throw error;
    }
}

// 将文件读取为Base64
function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
        try {
            // 健壮地获取文件对象，确保使用有效的Blob
            let fileToRead = file;
            
            // 尝试获取原始文件对象
            if (file.originalFile) {
                fileToRead = file.originalFile;
            }
            
            // 再次检查是否有file属性
            if (fileToRead.file && fileToRead.file instanceof Blob) {
                fileToRead = fileToRead.file;
            }
            
            // 检查是否为Blob类型
            if (!(fileToRead instanceof Blob)) {
                console.error('文件不是Blob类型:', fileToRead);
                reject(new Error('参数不是Blob类型'));
                return;
            }
        
            const reader = new FileReader();
            reader.onloadend = () => {
                try {
                    // 移除Data URL前缀
                    const base64String = reader.result.split(',')[1];
                    resolve(base64String);
                } catch (error) {
                    console.error('处理Base64数据失败:', error);
                    reject(new Error('读取文件失败'));
                }
            };
            reader.onerror = (error) => {
                console.error('文件读取错误:', error);
                reject(new Error('文件读取失败: ' + error.message));
            };
            reader.readAsDataURL(fileToRead);
        } catch (error) {
            console.error('readFileAsBase64函数发生错误:', error);
            reject(new Error('处理文件时发生错误: ' + error.message));
        }
    });
}

// 创建分享链接
function createShareLinks(uploadResults) {
    return uploadResults.map(result => {
        const baseUrl = window.location.origin + window.location.pathname;
        let shareUrl = `${baseUrl}?share=${result.id}`;
        
        if (result.hasPassword) {
            // 注意：实际项目中需要更安全的密码保护机制
            shareUrl += `&protected=true`;
        }
        
        return {
            ...result,
            shareUrl: shareUrl
        };
    });
}

// 保存文件信息
function saveFileInfo(files) {
    const savedFiles = JSON.parse(localStorage.getItem('gitcloud_files') || '[]');
    const updatedFiles = [...savedFiles, ...files];
    localStorage.setItem('gitcloud_files', JSON.stringify(updatedFiles));
}

// 加载文件列表
function loadFileList() {
    const files = JSON.parse(localStorage.getItem('gitcloud_files') || '[]');
    
    // 清空现有列表
    while (uploadedFiles.firstChild) {
        uploadedFiles.removeChild(uploadedFiles.firstChild);
    }
    
    if (files.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <i class="fas fa-folder-open"></i>
            <p>暂无上传的文件</p>
        `;
        uploadedFiles.appendChild(emptyState);
        return;
    }
    
    // 按时间倒序排序
    files.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    
    files.forEach(file => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        
        const fileInfo = document.createElement('div');
        fileInfo.className = 'file-info';
        
        const fileName = document.createElement('div');
        fileName.className = 'file-name';
        fileName.textContent = file.fileName;
        
        const fileMeta = document.createElement('div');
        fileMeta.className = 'file-meta';
        fileMeta.innerHTML = `
            ${formatFileSize(file.size)} → ${formatFileSize(file.compressedSize)} 
            • ${file.compressionType !== 'none' ? file.compressionType.toUpperCase() : '未压缩'}
            • ${file.secondaryCompressed ? '二次压缩' : '普通压缩'}
            • ${formatDate(file.uploadDate)}
            • ${file.hasPassword ? '密码保护' : '公开'}
        `;
        
        fileInfo.appendChild(fileName);
        fileInfo.appendChild(fileMeta);
        
        const fileActions = document.createElement('div');
        fileActions.className = 'file-actions';
        
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'action-btn';
        downloadBtn.innerHTML = '<i class="fas fa-download"></i> 下载';
        downloadBtn.addEventListener('click', () => handleDownload(file));
        
        const shareBtn = document.createElement('button');
        shareBtn.className = 'action-btn primary';
        shareBtn.innerHTML = '<i class="fas fa-share-alt"></i> 分享';
        shareBtn.addEventListener('click', () => showShareModal(file));
        
        fileActions.appendChild(downloadBtn);
        fileActions.appendChild(shareBtn);
        
        fileItem.appendChild(fileInfo);
        fileItem.appendChild(fileActions);
        
        uploadedFiles.appendChild(fileItem);
    });
}

// 处理下载
function handleDownload(file) {
    if (file.hasPassword) {
        const enteredPassword = prompt('请输入访问密码：');
        if (enteredPassword !== file.password) {
            showNotification('密码错误，无法下载', 'error');
            return;
        }
    }
    
    // 模拟下载
    const link = document.createElement('a');
    link.href = file.downloadUrl;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('开始下载文件', 'success');
}

// 显示分享模态框
function showShareModal(file) {
    modalTitle.textContent = `分享文件：${file.fileName}`;
    
    const shareLinkContainer = document.createElement('div');
    shareLinkContainer.className = 'share-link-container';
    
    const shareLink = document.createElement('div');
    shareLink.className = 'share-link';
    shareLink.textContent = file.shareUrl;
    
    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = '复制链接';
    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(file.shareUrl).then(() => {
            copyBtn.textContent = '已复制！';
            setTimeout(() => {
                copyBtn.textContent = '复制链接';
            }, 2000);
        });
    });
    
    shareLinkContainer.appendChild(shareLink);
    shareLinkContainer.appendChild(copyBtn);
    
    const fileDetails = document.createElement('div');
    fileDetails.innerHTML = `
        <h4>文件详情</h4>
        <p><strong>文件名：</strong>${file.fileName}</p>
        <p><strong>大小：</strong>${formatFileSize(file.size)} → ${formatFileSize(file.compressedSize)}</p>
        <p><strong>压缩方式：</strong>${file.compressionType !== 'none' ? file.compressionType.toUpperCase() : '未压缩'} ${file.secondaryCompressed ? '(二次压缩)' : ''}</p>
        <p><strong>上传时间：</strong>${formatDate(file.uploadDate)}</p>
        <p><strong>访问保护：</strong>${file.hasPassword ? '密码保护（密码：' + file.password + '）' : '公开访问'}</p>
    `;
    
    // 清空模态框内容
    while (modalBody.firstChild) {
        modalBody.removeChild(modalBody.firstChild);
    }
    
    modalBody.appendChild(shareLinkContainer);
    modalBody.appendChild(fileDetails);
    
    // 显示模态框
    modal.style.display = 'flex';
}

// 显示多个分享链接模态框
function showShareLinksModal(files) {
    modalTitle.textContent = '文件上传成功！';
    
    const container = document.createElement('div');
    
    files.forEach(file => {
        const shareLinkContainer = document.createElement('div');
        shareLinkContainer.className = 'share-link-container';
        
        const shareLink = document.createElement('div');
        shareLink.className = 'share-link';
        shareLink.textContent = file.shareUrl;
        
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-btn';
        copyBtn.textContent = '复制链接';
        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(file.shareUrl).then(() => {
                copyBtn.textContent = '已复制！';
                setTimeout(() => {
                    copyBtn.textContent = '复制链接';
                }, 2000);
            });
        });
        
        shareLinkContainer.appendChild(shareLink);
        shareLinkContainer.appendChild(copyBtn);
        
        container.appendChild(shareLinkContainer);
    });
    
    // 清空模态框内容
    while (modalBody.firstChild) {
        modalBody.removeChild(modalBody.firstChild);
    }
    
    modalBody.appendChild(container);
    
    // 显示模态框
    modal.style.display = 'flex';
}

// 关闭模态框
function closeModalWindow() {
    modal.style.display = 'none';
    
    // 清理事件监听器，避免内存泄漏
    if (modal.cleanupFunctions && modal.cleanupFunctions.length > 0) {
        modal.cleanupFunctions.forEach(cleanupFn => {
            if (typeof cleanupFn === 'function') {
                cleanupFn();
            }
        });
        modal.cleanupFunctions = [];
    }
    
    // 恢复关闭按钮显示
    if (closeModal) {
        closeModal.style.display = 'block';
    }
}

// 显示GitHub授权提示
function showAuthorizationPrompt() {
    // 检查是否已经保存了有效的token（未过期）
    const savedUserData = JSON.parse(localStorage.getItem('gitcloud_user_data') || '{}');
    const tokenExpiry = savedUserData.tokenExpiry ? new Date(savedUserData.tokenExpiry) : null;
    const now = new Date();
    
    // 如果有有效的token且未过期，直接使用
    if (savedUserData.user && savedUserData.repo && savedUserData.token && 
        (!tokenExpiry || now < tokenExpiry)) {
        githubUser = savedUserData.user;
        githubRepo = savedUserData.repo;
        githubToken = savedUserData.token;
        return Promise.resolve();
    }
    
    return new Promise((resolve) => {
        modalTitle.textContent = 'GitHub授权';
        
        const authForm = document.createElement('div');
        authForm.className = 'quark-auth-form';
        authForm.innerHTML = `
            <p>请输入您的GitHub信息以启用文件存储功能：</p>
            <div class="form-group">
                <label for="github-user">GitHub用户名：</label>
                <input type="text" id="github-user" class="quark-input" placeholder="您的GitHub用户名" value="${savedUserData.user || ''}">
            </div>
            <div class="form-group">
                <label for="github-repo">仓库名称：</label>
                <input type="text" id="github-repo" class="quark-input" placeholder="用于存储文件的仓库名" value="${savedUserData.repo || ''}">
            </div>
            <div class="form-group">
                <label for="github-token">GitHub Token：</label>
                <input type="password" id="github-token" class="quark-input" placeholder="需要repo权限的Personal Access Token">
                <p class="form-note">请创建一个具有repo权限的Personal Access Token：<a href="https://github.com/settings/tokens" target="_blank">GitHub Settings</a></p>
            </div>
            <button id="save-auth" class="quark-btn primary-btn">保存并授权</button>
        `;
    
    // 清空模态框内容
    while (modalBody.firstChild) {
        modalBody.removeChild(modalBody.firstChild);
    }
    
    modalBody.appendChild(authForm);
    
    // 绑定保存事件
    const saveAuthBtn = document.getElementById('save-auth');
    saveAuthBtn.addEventListener('click', () => {
        const user = document.getElementById('github-user').value;
        const repo = document.getElementById('github-repo').value;
        const token = document.getElementById('github-token').value;
        
        if (!user || !repo || !token) {
            showNotification('请填写所有必填字段', 'error');
            return;
        }
        
        // 设置token过期时间（30天）
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30);
        
        // 保存授权信息
        saveUserData(user, repo, token, expiryDate.toISOString());
        
        // 关闭模态框
        modal.style.display = 'none';
        closeModal.style.display = 'block';
        
        showNotification('授权成功！', 'success');
        resolve();
    });
    
    // 禁用关闭按钮
    closeModal.style.display = 'none';
    
    // 显示模态框
    modal.style.display = 'flex';
    
    // 阻止点击模态框外部关闭
    const modalClickHandler = function(event) {
        if (event.target === modal) {
            showNotification('请先完成GitHub授权才能使用服务', 'info');
        }
    };
    modal.addEventListener('click', modalClickHandler);
    
    // 清理函数
    const cleanup = function() {
        modal.removeEventListener('click', modalClickHandler);
    };
    
    // 保存到对象中以便后续移除事件监听器
    if (!modal.cleanupFunctions) modal.cleanupFunctions = [];
    modal.cleanupFunctions.push(cleanup);
    });
}

// 保存用户数据
function saveUserData(user, repo, token, tokenExpiry) {
    githubUser = user;
    githubRepo = repo;
    githubToken = token;
    
    // 保存用户数据，包括过期时间
    localStorage.setItem('gitcloud_user_data', JSON.stringify({ user, repo, token, tokenExpiry }));
}

// 加载用户数据
function loadUserData() {
    try {
        const savedUserData = JSON.parse(localStorage.getItem('gitcloud_user_data') || '{}');
        const tokenExpiry = savedUserData.tokenExpiry ? new Date(savedUserData.tokenExpiry) : null;
        const now = new Date();
        
        // 检查token是否有效且未过期
        if (savedUserData.user && savedUserData.repo && savedUserData.token && 
            (!tokenExpiry || now < tokenExpiry)) {
            githubUser = savedUserData.user;
            githubRepo = savedUserData.repo;
            githubToken = savedUserData.token;
        }
    } catch (error) {
        console.error('加载用户数据失败:', error);
        // 如果出错，尝试加载旧格式的数据
        const oldUser = localStorage.getItem('gitcloud_user') || '';
        const oldRepo = localStorage.getItem('gitcloud_repo') || '';
        const oldToken = localStorage.getItem('gitcloud_token') || '';
        
        if (oldUser && oldRepo && oldToken) {
            // 迁移到新格式
            const expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + 30);
            saveUserData(oldUser, oldRepo, oldToken, expiryDate.toISOString());
            
            // 清除旧格式数据
            localStorage.removeItem('gitcloud_user');
            localStorage.removeItem('gitcloud_repo');
            localStorage.removeItem('gitcloud_token');
        }
    }
}

// saveUserData函数已在上方定义

// 显示通知
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // 显示通知
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // 自动关闭
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 格式化日期
function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 处理URL参数（用于分享链接）
function handleUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    const isProtected = params.get('protected') === 'true';
    
    if (shareId) {
        const files = JSON.parse(localStorage.getItem('gitcloud_files') || '[]');
        const sharedFile = files.find(file => file.id === shareId);
        
        if (sharedFile) {
            if (isProtected && sharedFile.hasPassword) {
                const passwordModal = document.createElement('div');
                passwordModal.className = 'modal';
                passwordModal.style.display = 'flex';
                passwordModal.innerHTML = `
                    <div class="modal-content">
                        <h3>需要密码访问</h3>
                        <p>此文件受密码保护，请输入密码：</p>
                        <input type="password" id="access-password" placeholder="请输入密码" style="width: 100%; padding: 10px; margin-bottom: 20px; border: 1px solid #ddd; border-radius: 6px;">
                        <button id="verify-password" style="width: 100%; padding: 12px; background: #667eea; color: white; border: none; border-radius: 6px; cursor: pointer;">验证密码</button>
                    </div>
                `;
                
                document.body.appendChild(passwordModal);
                
                document.getElementById('verify-password').addEventListener('click', () => {
                    const enteredPassword = document.getElementById('access-password').value;
                    if (enteredPassword === sharedFile.password) {
                        document.body.removeChild(passwordModal);
                        showShareModal(sharedFile);
                    } else {
                        showNotification('密码错误，请重试', 'error');
                    }
                });
            } else {
                showShareModal(sharedFile);
            }
        }
    }
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', () => {
    init();
    handleUrlParams();
});