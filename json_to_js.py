import json,sys,os
# python json_to_js.py data/ibn-ezra/bereshit.json  -> data/ibn-ezra/bereshit.js
for p in sys.argv[1:]:
    key="/".join(p.replace("\\","/").split("/")[-2:])[:-5]
    open(p[:-5]+".js","w",encoding="utf-8").write("TD(%s,%s);"%(json.dumps(key),open(p,encoding="utf-8").read()))
