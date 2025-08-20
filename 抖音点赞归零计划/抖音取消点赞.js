// 简单视频点赞脚本
// 专门用于抖音视频页面：取消点赞 + 滚动到下一个视频
// 作者：shaozi大帅比
// 时间：2025-06-23
// 版本：1.0.1
// 更新：添加了熔断机制，连续失败10次后暂停1分钟
// 说明：这个脚本可以自动取消点赞和滚动到下一个视频
// 使用方法：在控制台输入 s 开始自动取消点赞和滚动
// 使用方法：在控制台输入 q 停止自动操作
// 使用方法：或者输入: start() / stop()
console.log('🎵 抖音视频取消点赞脚本已加载！🎵');

// ===== 在这里设置选择器 =====
// 默认不用管 有特殊情况需要修改
const CUSTOM_SELECTOR = '[class="SrsmYBkS R8fA8Vp7 LKVXGAkN b1kBsbLh"]'; 

// 调试函数：显示元素信息
function debugElement(element, index) {
    console.log(` 已经找到点赞按钮:`);
    
}

// 等待元素出现
function waitForElement(selector, timeout = 10000) {
    return new Promise((resolve) => {
        const startTime = Date.now();
        
        const checkElement = () => {
            const element = document.querySelector(selector);
            if (element && element.offsetParent !== null) {
                resolve(element);
                return;
            }
            
            if (Date.now() - startTime > timeout) {
                console.log('⏰ 等待超时，继续执行');
                resolve(null);
                return;
            }
            
            setTimeout(checkElement, 500); // 每500ms检查一次
        };
        
        checkElement();
    });
}

// 鼠标悬停并点击
async function hoverAndClick(element) {
    return new Promise((resolve) => {
        
        // 创建鼠标悬停事件
        const mouseoverEvent = new MouseEvent('mouseover', {
            bubbles: true,
            cancelable: true,
            view: window
        });
        
        // 创建鼠标进入事件
        const mouseenterEvent = new MouseEvent('mouseenter', {
            bubbles: true,
            cancelable: true,
            view: window
        });
        
        // 创建鼠标移动事件
        const mousemoveEvent = new MouseEvent('mousemove', {
            bubbles: true,
            cancelable: true,
            view: window
        });
        
        // 触发悬停事件
        element.dispatchEvent(mouseoverEvent);
        element.dispatchEvent(mouseenterEvent);
        element.dispatchEvent(mousemoveEvent);
        
        // 0.1秒后点击
        setTimeout(() => {
            try {
                element.click();
                console.log('✅ 取消成功！');
                resolve(true);
            } catch (error) {
                try {
                    element.dispatchEvent(new Event('click', { bubbles: true }));
                    console.log('✅ dispatchEvent 成功！');
                    resolve(true);
                } catch (error2) {
                    console.log('❌ 所有点击方法都失败');
                    resolve(false);
                }
            }
        }, 100); // 0.1秒悬停
    });
}

// 取消点赞
async function unlikeVideo() {
    
    let found = false;
    
    // 优先使用自定义选择器
    if (CUSTOM_SELECTOR) {
        // 等待元素出现
        const element = await waitForElement(CUSTOM_SELECTOR);
        if (element) {
            console.log('点击取消...');
            found = await hoverAndClick(element);
        } else {
            console.log('⚠️ 未找到点赞按钮');
        }
    }
    
    // 如果自定义选择器没找到，使用默认方法
    if (!found) {
        const selectors = [
            '[data-e2e="like-button"]',
            '.like-button',
            '[class*="like"]',
            '[class*="heart"]',
            'button[class*="like"]',
            'button[class*="heart"]'
        ];
        
        for (let selector of selectors) {
            const element = await waitForElement(selector);
            if (element) {
                found = await hoverAndClick(element);
                if (found) break;
            }
        }
    }
    
    if (!found) {
        console.log('⚠️ 未找到点赞按钮');
    }
    
    return found;
}

// 滚动到下一个视频
function scrollDown() {
    console.log('下一个视频...');
    
    try {
        window.dispatchEvent(new WheelEvent('wheel', {
            deltaY: 100,
            bubbles: true
        }));
        
        document.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowDown',
            keyCode: 40,
            bubbles: true
        }));
        
        window.scrollBy(0, window.innerHeight);
        
    } catch (error) {
        console.log('❌ 滚动失败');
    }
}

// --- 主要功能 ---
// 将 setInterval 改为递归的 setTimeout，确保操作按顺序完成
// 避免异步问题导致滚动不执行

let timerId = null; // 用于存储 setTimeout 的ID，方便停止
let isRunning = false;
let operationCount = 0;
let consecutiveErrors = 0; // 新增：连续错误计数器
const MAX_CONSECUTIVE_ERRORS = 10; // 新增：最大连续错误次数
const ERROR_WAIT_TIME = 60000; // 新增：错误等待时间（1分钟）

async function runCycle() {
    if (!isRunning) {
        console.log('⏹️ 任务已停止。');
        return;
    }

    // 检查是否达到连续失败上限，触发熔断机制
    if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        console.log(`❌ 已连续失败 ${MAX_CONSECUTIVE_ERRORS} 次，将暂停运行 1 分钟...`);
        consecutiveErrors = 0; // 重置计数器，为下次恢复做准备
        timerId = setTimeout(() => {
            if (isRunning) {
                console.log('⏰ 暂停结束，重新开始运行。');
                runCycle();
            }
        }, ERROR_WAIT_TIME);
        return; // 中断当前执行流程，等待暂停结束
    }

    operationCount++;
    console.log(` 第 ${operationCount} 次操作...`);

    // 1. 取消点赞
    const success = await unlikeVideo();

    // 2. 根据结果执行下一步
    if (success) {
        consecutiveErrors = 0; // 操作成功，重置错误计数器
        console.log('✅ 取消成功，准备滚动...');
        // 停顿2秒，等待页面响应
        setTimeout(() => {
            if (!isRunning) return; // 在等待期间可能被停止
            scrollDown();
            // 滚动后，再等一小段时间开始下个循环，给视频加载时间
            timerId = setTimeout(runCycle, 1000); 
        }, 2000); // 这是您设置的2秒停顿
    } else {
        consecutiveErrors++; // 操作失败，错误计数器+1
        console.log(` 操作失败，当前连续失败次数: ${consecutiveErrors}/${MAX_CONSECUTIVE_ERRORS}`);
        // 即使没成功，也直接尝试滚动到下一个视频
        scrollDown();
        // 滚动后，等一小段时间开始下个循环
        timerId = setTimeout(runCycle, 2000);
    }
}

// 开始
function start() {
    if (isRunning) {
        console.log('🚫 已在运行中...');
        return;
    }
    console.log('🚀 开始自动取消点赞和滚动...');
    isRunning = true;
    operationCount = 0; // 重置计数
    runCycle(); // 立即开始第一个循环
}

// 停止
function stop() {
    if (!isRunning) {
        console.log('ℹ️ 当前没有正在运行的任务。');
        return;
    }
    isRunning = false;
    if (timerId) {
        clearTimeout(timerId); // 清除等待中的下一次操作
    }
    console.log('⏹️ 已发送停止指令，将在当前操作完成后停止。总共操作', operationCount, '次');
}

// 测试取消点赞
function testUnlike() {
    console.log('🧪 测试取消点赞...');
    unlikeVideo();
}

// 测试滚动
function testScroll() {
    console.log('🧪 测试滚动...');
    scrollDown();
}

// 调试选择器
function debugSelector() {
    const elements = document.querySelectorAll(CUSTOM_SELECTOR);
    console.log(`找到 ${elements.length} 个元素`);
    
    elements.forEach((element, index) => {
        debugElement(element, index);
    });
}

// --- 控制指令 ---
// 使用 s (start) 和 q (quit).
try {
    Object.defineProperty(window, 's', {
        get: function() {
            start();
            return '✅ 收到指令 s，脚本开始运行...';
        },
        configurable: true // 允许再次定义
    });

    Object.defineProperty(window, 'q', {
        get: function() {
            stop();
            return '🛑 收到指令 q，脚本停止运行...';
        },
        configurable: true // 允许再次定义
    });
    console.log('✅ 快捷指令 s (开始) 和 q (停止) 已设置。');
} catch (e) {
    console.error("无法创建快捷指令。", e);
}

// 添加到全局
window.start = start;
window.stop = stop;
window.testUnlike = testUnlike;
window.testScroll = testScroll;
window.debugSelector = debugSelector;

console.log('📝 使用方法:');
console.log('  - 在控制台输入 s 开始自动取消点赞');
console.log('  - 在控制台输入 q 停止自动操作');
console.log('  - 或者输入: start() / stop()');
console.log('  - 测试: testUnlike() / testScroll()');
console.log('  - 调试: debugSelector()');
console.log('🚀 在控制台输入 s 开始自动取消点赞和滚动...'); 