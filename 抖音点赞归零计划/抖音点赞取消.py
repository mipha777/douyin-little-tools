# 抖音取消点赞
# 作者：shaozi大帅比
# 时间：2025-06-22

from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
import time
import re

url = 'https://www.douyin.com/user/self?from_tab_name=main&showTab=like'
driver = webdriver.Chrome()
driver.get(url)
input("扫码登录后，按回车")
wait = WebDriverWait(driver, 10)

i = 1
num = 0

while 1:
    try:
        # 滑轮滑两下
        driver.execute_script("window.scrollBy(0, 1000);")
        time.sleep(0.5)
        driver.execute_script("window.scrollBy(0, 1000);")
        time.sleep(0.5)
        # 点击批量管理
        mira_manage = wait.until(EC.element_to_be_clickable((By.CLASS_NAME, 'Lhz5DHyQ')))
        mira_manage.click()
        time.sleep(0.5)
        # 全选
        mira_all_checkbox = wait.until(EC.element_to_be_clickable((By.CLASS_NAME, 'semi-checkbox-inner-display')))
        mira_all_checkbox.click()
        time.sleep(0.5)
        # 取消喜欢
        mira_like = wait.until(EC.element_to_be_clickable((By.CLASS_NAME, 'GGdxyw9h')))
        mira_like.click()
        time.sleep(0.5)
        # 报数
        count = driver.find_element(By.CLASS_NAME, 'XBnecyV8').text
        # count = 确认取消 53 个喜欢的作品, 取消后不可恢复
        count = re.sub('[^0-9]', '', count)
        num += int(count)
        # 确认取消
        mira_cancel = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, '.semi-button.semi-button-primary.YEJIGlOG')))
        mira_cancel.click()

        print(f'删除第{i}次')
        print(f'合计删除{num}个')
        i += 1
        time.sleep(5)

    except TimeoutException:
        print("等待超时，Sb抖音")

    except Exception as e:
        print(f"出现别的异常，加载慢，Sb抖音")

