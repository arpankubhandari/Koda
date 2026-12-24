PKG       := com.akb.koda.tv
SDK       ?= $(HOME)/Library/Android/sdk
BT        ?= $(SDK)/build-tools/36.0.0
PLATFORM  ?= $(SDK)/platforms/android-34/android.jar
KEYSTORE  ?= $(HOME)/.android/debug.keystore
JAVA_HOME ?= $(shell /usr/libexec/java_home -v 17)
export JAVA_HOME
export PATH := $(JAVA_HOME)/bin:$(PATH)

-include local.mk
TV  ?=
ADB := adb $(if $(TV),-s $(TV))

ifdef DEV
PKG  := com.akb.koda.tv.dev
B    := build-dev
APK  := $(B)/koda-dev.apk
else
B    := build
APK  := $(B)/koda.apk
endif
SRC := $(shell find src -name '*.java')
RES := $(shell find res -type f)

.PHONY: all install start stop devtools log clean dev dev-install dev-start dev-devtools

all: $(APK)

$(APK): AndroidManifest.xml $(SRC) $(RES)
	rm -rf $(B) && mkdir -p $(B)/classes
	$(BT)/aapt2 compile --dir res -o $(B)/res.zip
	sed $(if $(DEV),'s|android:label="@string/app_name"|android:label="Koda Dev"|','') AndroidManifest.xml > $(B)/AndroidManifest.xml
	$(BT)/aapt2 link -I $(PLATFORM) --manifest $(B)/AndroidManifest.xml $(if $(DEV),--rename-manifest-package $(PKG)) \
		-o $(B)/app.unsigned.apk $(B)/res.zip
	javac -source 8 -target 8 -parameters -Xlint:-options -encoding UTF-8 -bootclasspath $(PLATFORM):$(BT)/core-lambda-stubs.jar -d $(B)/classes $(SRC)
	$(BT)/d8 --release --min-api 28 --lib $(PLATFORM) --output $(B) $$(find $(B)/classes -name '*.class')
	cd $(B) && zip -q app.unsigned.apk classes.dex
	$(BT)/zipalign -f -p 4 $(B)/app.unsigned.apk $(B)/app.aligned.apk
	$(BT)/apksigner sign --ks $(KEYSTORE) --ks-pass pass:android --ks-key-alias androiddebugkey \
		--key-pass pass:android --out $@ $(B)/app.aligned.apk
	@ls -lh $@

install: $(APK)
	$(ADB) install -r $(APK)

start:
	$(ADB) shell am start -n $(PKG)/com.akb.koda.tv.MusicTvActivity

stop:
	$(ADB) shell am force-stop $(PKG)

devtools:
	@pid=$$($(ADB) shell pidof $(PKG)); test -n "$$pid" || { echo "app is not running"; exit 1; }; \
	$(ADB) forward tcp:9222 localabstract:webview_devtools_remote_$$pid && echo "http://localhost:9222/json"

log:
	$(ADB) logcat -s koda chromium

clean:
	rm -rf $(B)

dev dev-install dev-start dev-devtools:
	@$(MAKE) --no-print-directory DEV=1 $(patsubst dev-%,%,$(patsubst dev,all,$@))
