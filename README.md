# README #

## 基本資料
醫療床專案  

asana: 
https://app.asana.com/1/1202996349936375/project/1209796090061379/list/1209806982637274  

Tech Doc:  
https://docs.google.com/document/d/1vMea05_0qCVoCWMnA3Xy-JHtAm3CVK-i9IlNXnZAXLE/edit?tab=t.0
 
## 安裝虛擬環境
因為本案使用raspberry pi，某些特定的套件只能運行在raspberry pi上  
```bash
# Fully install
pip install -r requirements.txt

# Only install specific packages for pi
pip install -r requirements-pi.txt
```

如果只是單純開發web-app，可以使用  
```bash
pip install -r requirements-common.txt
```

## 佈署資訊
程式路徑：/home/user/service/medbed  
logs 路徑：/home/user/data/medbed/logs  


<!-- To run test_mobility_immersion.py  -->
pytest test/ --html=report.html --self-contained-html
